'use client';

// React & Router
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// Stripe
import { loadStripe } from '@stripe/stripe-js';
import { Elements, useStripe, useElements } from '@stripe/react-stripe-js';

// Contexts
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';

// Utils
import { createPaymentIntent } from '../../utils/mockPaymentAPI';
import { CASE_REQUIRED, DELIVERY_COUNTRIES, getDeliveryOptions, getShippingCost, hasCase, isExpress } from '../../utils/shipping';
import { getMaxAvailableQuantity, initializeQuantities } from '../../utils/inventory';
import { isCharmUsedInCreateYoursItem } from '../../utils/cartHelpers';
import { getOrderNumberFromPaymentIntentId } from '../../utils/paymentsucess/helpers';

// Components
import CheckoutHeader from './components/CheckoutHeader';
import LoadingState from './components/LoadingState';
import CustomerInfoForm from './components/CustomerInfoForm';
import PaymentSection from './components/PaymentSection';
import OrderSummary from './components/OrderSummary';
import MobileOrderSummary from './components/MobileOrderSummary';
import ShippingInfoModal from './components/ShippingInfoModal';

// --- Constants ---
// Get Stripe publishable key from environment
// In Next.js, NEXT_PUBLIC_* variables are injected at build time and available via process.env
// Access them directly - they're available in both server and client code
const getStripeKey = () => {
  if (typeof process !== 'undefined' && process.env) {
    return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || 
           process.env.VITE_STRIPE_PUBLISHABLE_KEY || 
           '';
  }
  return '';
};

const stripePublishableKey = getStripeKey();

// Publishable keys must start with pk_ — using sk_ here causes PaymentIntent mismatch errors
const publishableKeyLooksInvalid =
  !!stripePublishableKey && !stripePublishableKey.startsWith('pk_');

// Debug logging in development
if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'development') {
  console.log('[Checkout] Stripe key check:', {
    hasProcess: typeof process !== 'undefined',
    hasEnv: typeof process !== 'undefined' && !!process.env,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: typeof process !== 'undefined' ? !!process.env?.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY : false,
    VITE_STRIPE_PUBLISHABLE_KEY: typeof process !== 'undefined' ? !!process.env?.VITE_STRIPE_PUBLISHABLE_KEY : false,
    stripePublishableKey: stripePublishableKey ? `${stripePublishableKey.substring(0, 12)}...` : 'NOT SET',
    publishableKeyLooksInvalid,
  });
  if (publishableKeyLooksInvalid) {
    console.error(
      '[Checkout] NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY must start with pk_test_ or pk_live_. A secret key (sk_...) was set by mistake.'
    );
  }
  // Warn if using live key on localhost – use test keys locally to avoid 400 and Stripe’s HTTPS warning
  if (stripePublishableKey && stripePublishableKey.startsWith('pk_live_') && typeof window !== 'undefined' && (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1')) {
    console.warn(
      '[Checkout] Live Stripe key (pk_live_...) on localhost (HTTP). Prefer test keys in .env.local: pk_test_... + sk_test_... from the same Stripe account.'
    );
  }
}

// In development over HTTP (localhost), Stripe.js logs a warning that live integrations must use HTTPS.
// Suppress that single warning so the console stays clean; it does not apply to local testing.
if (typeof window !== 'undefined' && (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1') && !console.__stripeHttpWarnPatched) {
  const _originalWarn = console.warn;
  console.warn = (...args) => {
    const msg = typeof args[0] === 'string' ? args[0] : String(args[0] ?? '');
    if (msg.includes('Stripe.js') && msg.includes('HTTP')) return;
    _originalWarn.apply(console, args);
  };
  console.__stripeHttpWarnPatched = true;
}

// Only load Stripe when we have a real publishable key (avoid silent Element load failures)
const isPlaceholderStripeKey =
  !stripePublishableKey ||
  publishableKeyLooksInvalid ||
  stripePublishableKey === 'pk_test_51234567890abcdefghijklmnopqrstuvwxyz1234567890' ||
  !/^pk_(test|live)_/.test(stripePublishableKey);

const stripePromise = isPlaceholderStripeKey
  ? Promise.resolve(null)
  : loadStripe(stripePublishableKey);

const CURRENCY_MULTIPLIERS = {
  'jpy': 1,  // Japanese Yen doesn't use decimals
  'krw': 1,  // South Korean Won doesn't use decimals
  'vnd': 1,  // Vietnamese Dong doesn't use decimals
};

const getCustomerFullName = (info) =>
  [info?.name, info?.surname]
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .join(' ');

const getNameValidationError = (info) => {
  const name = String(info?.name || '').trim();
  const surname = String(info?.surname || '').trim();
  if (!name && !surname) return 'Please enter your name and surname.';
  if (!name) return 'Please enter your name.';
  if (!surname) return 'Please enter your surname.';
  return null;
};

const getPhoneDigits = (value) => String(value || '').replace(/\D/g, '');

const toStripePhone = (value, country) => {
  const trimmed = String(value || '').trim();
  const digits = getPhoneDigits(trimmed);
  if (!digits) return '';
  if (trimmed.startsWith('+')) return `+${digits}`;
  if (country === 'US') return digits.length === 10 ? `+1${digits}` : `+${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `+44${digits.slice(1)}`;
  if (digits.startsWith('44')) return `+${digits}`;
  return `+${digits}`;
};

const getPhoneValidationError = (info) => {
  const digits = getPhoneDigits(info?.phone);
  if (!digits) return 'Please enter your phone number.';
  if (digits.length < 10 || digits.length > 15) return 'Please enter a valid phone number.';
  return null;
};

const CheckoutForm = ({ isNavigatingToSuccessRef: isNavigatingToSuccessRefProp, clientSecret, initialAmount }) => {
  // --- Hooks ---
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const { cart, getTotalPrice, clearCart, incrementItemQty, decrementItemQty, removeFromCart } = useCart();
  const { formatPrice, setCurrency, currency } = useCurrency();

  // --- State ---
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [paymentElementReady, setPaymentElementReady] = useState(false);
  const [showShippingInfo, setShowShippingInfo] = useState(false);
  const [showMobileSummary, setShowMobileSummary] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authenticatedEmail, setAuthenticatedEmail] = useState('');
  const [itemErrors, setItemErrors] = useState({});
  const [showNameErrors, setShowNameErrors] = useState(false);
  const [customerInfo, setCustomerInfo] = useState({
    email: '',
    name: '',
    surname: '',
    phone: '',
    deliveryMethod: 'standard',
    address: {
      line1: '',
      line2: '',
      city: '',
      postal_code: '',
      country: '',
      state: '',
    },
  });

  // --- Refs --- (use parent ref when provided so redirect-to-cart is skipped when navigating to success)
  const errorTimeoutsRef = useRef({});
  const localNavigateSuccessRef = useRef(false);
  const isNavigatingToSuccessRef = isNavigatingToSuccessRefProp ?? localNavigateSuccessRef;

  // --- Computed Values ---
  const subtotal = getTotalPrice();
  const selectedCountry = customerInfo.address.country;
  // Delivery is only added once the customer has chosen where to send the order
  const shippingCost = selectedCountry ? getShippingCost(cart, selectedCountry, customerInfo.deliveryMethod) : 0;
  const countryName = DELIVERY_COUNTRIES.find((c) => c.code === selectedCountry)?.name;
  const expressLabel = selectedCountry === 'US' ? 'United States express' : 'UK next business day';
  const shippingLabel = countryName && isExpress(customerInfo.deliveryMethod) ? expressLabel : countryName;
  const totalWithShipping = subtotal + shippingCost;
  const amountDue = Math.round(totalWithShipping * 100);

  // The payment is created without delivery. When the country or basket changes, the amount
  // to be charged has to follow. Updates run one after another so the last one always wins.
  const syncedAmountRef = useRef(initialAmount);
  const syncQueueRef = useRef(Promise.resolve());
  const syncAmount = () => {
    const update = async () => {
      if (syncedAmountRef.current === amountDue) return;
      await createPaymentIntent({
        amount: amountDue,
        items: cart,
        clientSecret,
        deliveryMethod: customerInfo.deliveryMethod,
        deliveryCountry: selectedCountry,
      });
      syncedAmountRef.current = amountDue;
      await elements?.fetchUpdates();
    };
    syncQueueRef.current = syncQueueRef.current.catch(() => {}).then(update);
    return syncQueueRef.current;
  };

  useEffect(() => {
    if (loading || cart.length === 0) return undefined;
    // If this fails, handleSubmit tries again before taking any payment
    const timer = setTimeout(() => syncAmount().catch(() => {}), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amountDue, elements]);

  // --- Effects ---
  // Suppress non-critical hCaptcha errors (used internally by Stripe for fraud detection)
  // These 401 errors are harmless - Stripe falls back to other fraud detection methods
  useEffect(() => {
    const handleUnhandledRejection = (event) => {
      const errorMessage = event.reason?.message || event.reason?.toString() || '';
      const errorUrl = event.reason?.url || '';
      
      // Suppress hCaptcha 401 errors (non-critical, Stripe handles gracefully)
      if (errorMessage.includes('hcaptcha') || 
          errorMessage.includes('hCaptcha') ||
          errorUrl.includes('api.hcaptcha.com') ||
          (errorMessage.includes('401') && errorMessage.includes('Unauthorized'))) {
        event.preventDefault(); // Prevent error from showing in console
      }
    };
    
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // All sales are in GBP
  useEffect(() => {
    setCurrency('GBP');
  }, [setCurrency]);

  // Check authentication status on mount and when returning from login
  useEffect(() => {
    const checkAuth = () => {
      const userEmail = localStorage.getItem('userEmail');
      const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
      
      if (isLoggedIn && userEmail) {
        setIsAuthenticated(true);
        setAuthenticatedEmail(userEmail);
        // Auto-fill email in customer info if empty
        setCustomerInfo(prev => {
          if (!prev.email) {
            return {
              ...prev,
              email: userEmail
            };
          }
          return prev;
        });
      } else {
        setIsAuthenticated(false);
        setAuthenticatedEmail('');
      }
    };
    
    checkAuth();
    
    // Check auth when window gains focus (user returns from login page)
    const handleFocus = () => {
      checkAuth();
    };
    
    // Also listen for storage changes (when user logs in/out in another tab)
    const handleStorageChange = (e) => {
      if (e.key === 'userEmail' || e.key === 'isLoggedIn') {
        checkAuth();
      }
    };
    
    window.addEventListener('focus', handleFocus);
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []); // Run once on mount
  
  // Auto-clear error messages after 6 seconds
  useEffect(() => {
    const timeouts = errorTimeoutsRef.current;
    
    Object.keys(itemErrors).forEach((itemKey) => {
      if (timeouts[itemKey]) {
        clearTimeout(timeouts[itemKey]);
      }
      
      timeouts[itemKey] = setTimeout(() => {
        setItemErrors(prev => {
          const newErrors = { ...prev };
          if (typeof newErrors[itemKey] === 'string') {
            delete newErrors[itemKey];
          } else if (newErrors[itemKey] && typeof newErrors[itemKey] === 'object') {
            delete newErrors[itemKey];
          }
          return newErrors;
        });
        delete timeouts[itemKey];
      }, 6000);
    });

    return () => {
      Object.values(timeouts).forEach(timeout => {
        clearTimeout(timeout);
      });
    };
  }, [itemErrors]);

  // Redirect if cart is empty
  useEffect(() => {
    if (cart.length === 0 && !isNavigatingToSuccessRef.current) {
      router.push('/cart');
    }
  }, [cart, router]);

  // Reset payment element ready state when elements change
  useEffect(() => {
    setPaymentElementReady(false);
  }, [elements]);

  // --- Handlers ---
  const handleIncrementWithCheck = (itemId) => {
    // Find item by ID or by index
    const item = typeof itemId === 'string' 
      ? cart.find(i => i.id === itemId)
      : (typeof itemId === 'number' && itemId >= 0 && itemId < cart.length ? cart[itemId] : null);
    
    if (!item) {
      return;
    }
    
    const maxAvailable = getMaxAvailableQuantity(item, cart);
    const canIncrement = maxAvailable === null || maxAvailable > 0;
    
    if (canIncrement) {
      incrementItemQty(itemId);
      // Clear error when successfully incrementing
      setItemErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[itemId];
        return newErrors;
      });
    } else {
      // Show inline error message for out of stock items
      let itemName = '';
      
      if (item.type === 'charm') {
        itemName = item.name || item.pin?.name || 'Charm';
        const errorMessage = `Oops! We don't have any more ${itemName} in stock right now, so you can't add more to your basket.`;
        setItemErrors(prev => ({
          ...prev,
          [itemId]: errorMessage
        }));
      } else {
        // For case items, just increment (they handle their own errors)
        console.log('⚠️ Case item - incrementing anyway despite inventory check');
        incrementItemQty(itemId);
      }
    }
  };

  const handleRemoveWithCheck = (index) => {
    const item = cart[index];
    if (item?.type === 'charm' && isCharmUsedInCreateYoursItem(item, cart, index)) {
      const errorKey = item.id ?? index;
      setItemErrors(prev => ({
        ...prev,
        [errorKey]: 'Remove the custom design first. OBS: Removing the design will delete the whole design including all its charms.'
      }));
      return;
    }
    removeFromCart(index);
  };

  // Handle decrement with error clearing
  const handleDecrementWithCheck = (itemId) => {
    decrementItemQty(itemId);
    // Clear error when decrementing
    setItemErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[itemId];
      return newErrors;
    });
  };


  // Redirect if cart is empty (but not if we're navigating to success page)
  useEffect(() => {
    // Don't redirect if we're navigating to success page
    if (cart.length === 0 && !isNavigatingToSuccessRef.current) {
      router.push('/cart');
    }
  }, [cart, router]);


  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'address.country') {
      // State and postcode belong to the previous country
      setCustomerInfo(prev => ({
        ...prev,
        deliveryMethod: 'standard',
        address: { ...prev.address, country: value, state: '', postal_code: '' },
      }));
      return;
    }
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setCustomerInfo(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setCustomerInfo(prev => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nameValidationError = getNameValidationError(customerInfo);
    const phoneValidationError = getPhoneValidationError(customerInfo);
    if (!selectedCountry) {
      setError('Please choose your delivery country.');
      return;
    }
    if (nameValidationError || phoneValidationError) {
      setShowNameErrors(true);
      setError(nameValidationError || phoneValidationError);
      return;
    }
    
    if (!stripe || !elements) {
      setError('Stripe is not loaded. Please wait...');
      return;
    }

    // Check if Payment Element is ready
    const paymentElement = elements.getElement('payment');
    if (!paymentElement) {
      setError('Payment form is not ready. Please wait...');
      return;
    }

    if (!paymentElementReady) {
      setError('Payment form is still loading. Please wait...');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Double-check inventory from Supabase before processing payment
      // This prevents race conditions where another customer bought the last item
      // Uses initializeQuantities (no cache clear) - fetch updates cache with fresh data
      await initializeQuantities();
      
      // Check each item in cart against current Supabase inventory
      // Allow purchase if user has the item in their cart (even if it shows as sold out)
      const outOfStockItems = [];
      
      // Group items by their inventory key (case+color or charm identity)
      const itemGroups = new Map();
      
      for (const item of cart) {
        let groupKey = '';
        let itemName = '';
        
        if (item.type === 'charm') {
          const category = item.category || item.pin?.category || 'colorful';
          const pinName = item.pin?.name || item.name || '';
          groupKey = `charm-${category}-${pinName}`;
          itemName = item.name || item.pin?.name || 'Charm';
        } else if (item.caseType && item.color) {
          groupKey = `case-${item.caseType}-${item.color}`;
          itemName = item.caseName || item.name || 'Passport Case';
        } else {
          groupKey = item.id || `item-${item.name}`;
          itemName = item.name || 'Item';
        }
        
        if (!itemGroups.has(groupKey)) {
          itemGroups.set(groupKey, {
            item: item,
            name: itemName,
            totalQuantity: 0
          });
        }
        
        const group = itemGroups.get(groupKey);
        group.totalQuantity += (item.quantity || 1);
      }
      
      // Check each group against base inventory (without cart subtraction)
      for (const [groupKey, group] of itemGroups) {
        // Get base inventory without subtracting cart items
        const baseInventory = getMaxAvailableQuantity(group.item, []);
        
        // If item has limited stock
        if (baseInventory !== null) {
          // Check if base inventory is sufficient for what's in cart
          // If baseInventory is 0, it means truly out of stock
          // If baseInventory > 0 but less than totalQuantity, insufficient stock
          if (baseInventory === 0 || group.totalQuantity > baseInventory) {
            outOfStockItems.push(group.name);
          }
        }
        // If baseInventory is null, it means unlimited stock - always allow
      }
      
      // If any items are out of stock, prevent payment
      if (outOfStockItems.length > 0) {
        const itemsList = outOfStockItems.length === 1 
          ? outOfStockItems[0]
          : outOfStockItems.slice(0, -1).join(', ') + ' and ' + outOfStockItems[outOfStockItems.length - 1];
        
        const errorMessage = `Sorry, ${itemsList} ${outOfStockItems.length === 1 ? 'is' : 'are'} no longer available. Please remove ${outOfStockItems.length === 1 ? 'it' : 'them'} from your cart and try again.`;
        setError(errorMessage);
        setLoading(false);
        return;
      }
      // Never take a payment for a different total than the one on screen
      try {
        await syncAmount();
      } catch (err) {
        setError('We could not update your total. You have not been charged. Please try again.');
        setLoading(false);
        return;
      }

      // Store pending order data before confirm (order # set after we have payment intent id)
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('paymentSuccessData', JSON.stringify({
            paymentIntent: null,
            customerInfo,
            items: [...cart],
            shippingCost,
            totalWithShipping,
            subtotal,
          }));
        }
      // Confirm the payment with Stripe
      // The clientSecret is automatically retrieved from Elements context
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success`,
          shipping: {
            name: getCustomerFullName(customerInfo),
            phone: toStripePhone(customerInfo.phone, selectedCountry) || undefined,
            address: {
              line1: customerInfo.address.line1,
              line2: customerInfo.address.line2 || undefined,
              city: customerInfo.address.city,
              postal_code: customerInfo.address.postal_code,
              country: customerInfo.address.country,
              state: customerInfo.address.state || undefined,
            },
          },
          payment_method_data: {
            billing_details: {
              name: getCustomerFullName(customerInfo),
              email: customerInfo.email,
              phone: toStripePhone(customerInfo.phone, selectedCountry),
              address: {
                line1: customerInfo.address.line1,
                line2: customerInfo.address.line2,
                city: customerInfo.address.city,
                postal_code: customerInfo.address.postal_code,
                country: customerInfo.address.country,
                state: customerInfo.address.state,
              },
            },
          },
        },
        redirect: 'if_required',
      });

      if (stripeError) {
        setError(stripeError.message || 'An error occurred while processing your payment.');
        setLoading(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Payment succeeded - order # = last 8 chars of payment intent id (e.g. 0AHYE3CX)
        isNavigatingToSuccessRef.current = true;
        const cartItemsCopy = [...cart];
        clearCart();
        if (typeof window !== 'undefined') {
          const prev = JSON.parse(sessionStorage.getItem('paymentSuccessData') || '{}');
          const orderNumber = getOrderNumberFromPaymentIntentId(paymentIntent.id);
          sessionStorage.setItem('paymentSuccessData', JSON.stringify({
            ...prev,
            orderNumber,
            paymentIntent,
            customerInfo,
            items: cartItemsCopy,
            shippingCost,
            totalWithShipping,
            subtotal,
          }));
        }
        router.push('/payment-success');
      } else if (paymentIntent && paymentIntent.status === 'requires_action') {
        // Payment requires additional action (e.g., 3D Secure)
        // Stripe will handle redirect automatically to return_url
        // After redirect completes, user will land on payment-success page
      } else if (paymentIntent) {
        // Other status (processing, requires_confirmation, etc.)
        isNavigatingToSuccessRef.current = true;
        const cartItemsCopy = [...cart];
        clearCart();
        if (typeof window !== 'undefined') {
          const prev = JSON.parse(sessionStorage.getItem('paymentSuccessData') || '{}');
          const orderNumber = getOrderNumberFromPaymentIntentId(paymentIntent.id);
          sessionStorage.setItem('paymentSuccessData', JSON.stringify({
            ...prev,
            orderNumber,
            paymentIntent,
            customerInfo,
            items: cartItemsCopy,
            shippingCost,
            totalWithShipping,
            subtotal,
          }));
        }
        router.push('/payment-success');
      }
      } catch (err) {
        setError('An error occurred while processing your payment.');
      } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full w-full">
      <MobileOrderSummary
        isOpen={showMobileSummary}
        onToggle={() => setShowMobileSummary(prev => !prev)}
        cartLength={cart.length}
        totalWithShipping={totalWithShipping}
        formatPrice={formatPrice}
        cart={cart}
        subtotal={subtotal}
        shippingCost={shippingCost}
        shippingLabel={shippingLabel}
        onShowShippingInfo={() => setShowShippingInfo(true)}
        onIncrement={handleIncrementWithCheck}
        onDecrement={handleDecrementWithCheck}
        onRemove={handleRemoveWithCheck}
        itemErrors={itemErrors}
      />
 
      <div className="flex flex-col lg:flex-row w-full ">
        {/* Checkout form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 mt-6 lg:mt-0 lg:p-6 w-full lg:w-1/2 lg:flex-shrink-0"
        > 
        {/* Customer Information */}
        <CustomerInfoForm 
          customerInfo={customerInfo}
          showNameErrors={showNameErrors}
          onInputChange={handleInputChange}
          disableCountry={loading}
          deliveryOptions={getDeliveryOptions(cart, selectedCountry)}
          isAuthenticated={isAuthenticated}
          authenticatedEmail={authenticatedEmail}
          onSignIn={(email) => {
            setIsAuthenticated(true);
            setAuthenticatedEmail(email);
          }}
          onSignOut={() => {
            setIsAuthenticated(false);
            setAuthenticatedEmail('');
            localStorage.removeItem('userId'); // Clear user ID
          }}
        />

        {/* Payment Information */}
        <PaymentSection
          paymentElementReady={paymentElementReady}
          error={error}
          onPaymentReady={() => setPaymentElementReady(true)}
          onPaymentError={(errorMessage) => {
            setError(errorMessage);
          }}
        />

        <button
          type="submit"
          disabled={!stripe || !elements || loading || !paymentElementReady}
          className="btn-happy w-full py-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed font-inter"
        >
          {loading ? 'Processing...' : 'Complete Payment'}
</button>
        </form>

        {/* Order Summary */}
        <aside className="hidden lg:flex border border-gray-200 bg-yellow-50 p-6 w-full lg:w-1/2 lg:sticky lg:top-20 mt-4 lg:mt-0 flex-col max-h-[calc(100vh-8rem)]">
          <div className="flex-1 overflow-hidden flex flex-col min-h-0">
            <OrderSummary
              cart={cart}
              formatPrice={formatPrice}
              subtotal={subtotal}
              shippingCost={shippingCost}
              shippingLabel={shippingLabel}
              totalWithShipping={totalWithShipping}
              onShowShippingInfo={() => setShowShippingInfo(true)}
              onIncrement={handleIncrementWithCheck}
              onDecrement={handleDecrementWithCheck}
              onRemove={handleRemoveWithCheck}
              itemErrors={itemErrors}
            />
          </div>
        </aside>
        
        <ShippingInfoModal
          isOpen={showShippingInfo}
          onClose={() => setShowShippingInfo(false)}
        />
      </div>
      
      {/* Footer Links */}
      <div className="w-full border-t border-gray-200 mt-8 pt-6 pb-6">
        <div className="max-w-6xl mx-auto px-4 lg:px-6">
          <div className="flex flex-wrap justify-center gap-4 md:gap-6 text-xs text-gray-600 font-normal font-inter">
            <Link 
              href="/returns" 
              className="hover:text-gray-900 transition-colors underline"
            >
              Refund Policy
            </Link>
            <span className="text-gray-300">|</span>
            <Link 
              href="/shipping" 
              className="hover:text-gray-900 transition-colors underline"
            >
              Shipping
            </Link>
            <span className="text-gray-300">|</span>
            <Link 
              href="/returns" 
              className="hover:text-gray-900 transition-colors underline"
            >
              Cancellations
            </Link>
            <span className="text-gray-300">|</span>
            <Link 
              href="/about" 
              className="hover:text-gray-900 transition-colors underline"
            >
              Contact
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

const Checkout = () => {
  const { cart, getTotalPrice } = useCart();
  const { currency, convertPrice } = useCurrency();
  const router = useRouter();
  const [options, setOptions] = useState(null);
  const [initialAmount, setInitialAmount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentError, setPaymentError] = useState(null);
  const hasInitializedRef = useRef(false);
  const isNavigatingToSuccessRef = useRef(false);
  const charmsOnly = cart.length > 0 && !hasCase(cart);

  useEffect(() => {
    // Don't redirect to cart if we're already on a different page or navigating to payment success
    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      if (cart.length === 0 && (currentPath === '/checkout' || currentPath.includes('/checkout')) && !isNavigatingToSuccessRef.current) {
        router.push('/cart');
        return;
      }
    }

    // Only initialize payment options once when we have items in cart
    if (cart.length === 0 || charmsOnly || hasInitializedRef.current || options !== null) {
      return;
    }

    const initializeOptions = async () => {
      try {
        hasInitializedRef.current = true;
        setLoading(true);
        setPaymentError(null); // Clear any previous errors
        
        // Starts without delivery; CheckoutForm adds it when the customer chooses a country
        const totalPriceInCurrency = convertPrice(getTotalPrice());
        
        // Convert to smallest currency unit (pence, cents, etc.)
        // For currencies like JPY that don't use decimals, multiply by 1
        const currencyMultipliers = {
          'jpy': 1,  // Japanese Yen doesn't use decimals
          'krw': 1,  // South Korean Won doesn't use decimals
          'vnd': 1,  // Vietnamese Dong doesn't use decimals
        };
        const multiplier = currencyMultipliers[currency.toLowerCase()] || 100;
        const amount = Math.round(totalPriceInCurrency * multiplier);
        const currencyCode = currency.toLowerCase();
        
        const paymentData = {
          amount,
          currency: currencyCode,
          items: cart,
          customerInfo: {},
        };
        
        const result = await createPaymentIntent(paymentData);
        const clientSecret = result?.client_secret;

        if (
          !clientSecret ||
          typeof clientSecret !== 'string' ||
          !clientSecret.includes('_secret_')
        ) {
          throw new Error(
            'Backend returned an invalid client secret. Redeploy Netlify functions and confirm STRIPE_SECRET_KEY is set.'
          );
        }

        setInitialAmount(amount);
        setOptions({
          clientSecret,
          appearance: {
            theme: 'stripe',
            variables: {
              colorPrimary: '#3b82f6',
              colorBackground: '#ffffff',
              colorText: '#1f2937',
              colorDanger: '#ef4444',
              fontFamily: 'system-ui, sans-serif',
              spacingUnit: '4px',
              borderRadius: '8px',
            },
          },
        });
      } catch (err) {
        // More detailed error message
        let errorMessage = 'Failed to initialize payment. ';
        if (err?.message) {
          errorMessage += err.message;
        } else {
          errorMessage += 'Please ensure the backend server is running on port 3001.';
        }
        
        setPaymentError(errorMessage);
        hasInitializedRef.current = false; // Allow retry on error
      } finally {
        setLoading(false);
      }
    };

    initializeOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.length]); // Only re-run if cart length changes (hasInitializedRef prevents re-init)

  if (charmsOnly) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <CheckoutHeader />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="text-h3 text-[#30279f]">Add a passport case</h1>
          <p className="mt-3 text-gray-700 font-inter">{CASE_REQUIRED}</p>
          <div className="mt-8 flex flex-col gap-3">
            <Link href="/passport-cases/economy" className="btn-happy py-3 text-sm font-inter">Choose a passport case</Link>
            <Link href="/ready-made" className="btn-happy btn-soft py-3 text-sm font-inter">See ready-made designs</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return <LoadingState />;
  }

  if (paymentError) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <CheckoutHeader />
        <div className="flex-1 flex items-center justify-center bg-white py-10">
          <div className="max-w-md mx-auto px-4 text-center">
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-red-900 mb-3" style={{fontFamily: "'Poppins', sans-serif"}}>
                Payment Setup Error
              </h2>
              <p className="text-red-700 mb-4 font-inter">
                {paymentError}
              </p>
              <div className="text-sm text-red-600 mb-4 font-inter">
                <p className="mb-2">To fix this issue:</p>
                <ol className="list-decimal list-inside space-y-1 text-left">
                  <li>Make sure your backend server is running: <code className="bg-red-100 px-1 rounded">npm run server</code></li>
                  <li>Verify the server is running on port 3001</li>
                  <li>Check that the proxy is configured correctly</li>
                  <li>Refresh this page to retry</li>
                </ol>
              </div>
              <button
                onClick={() => {
                  setPaymentError(null);
                  hasInitializedRef.current = false;
                  window.location.reload();
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors font-inter"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!options) {
    return <LoadingState />;
  }

  // Validate Stripe key is set and not the placeholder
  if (isPlaceholderStripeKey) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <CheckoutHeader />
        <div className="flex-1 flex items-center justify-center bg-white py-10">
          <div className="max-w-md mx-auto px-4 text-center">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-yellow-900 mb-3" style={{fontFamily: "'Poppins', sans-serif"}}>
                Stripe Configuration Missing
              </h2>
              <p className="text-yellow-700 mb-4 font-inter">
                {publishableKeyLooksInvalid
                  ? 'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is set to a secret key (sk_...). It must be the publishable key (pk_test_... or pk_live_...).'
                  : 'Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY in your environment variables.'}
              </p>
              <p className="text-xs text-yellow-600 mb-2 font-inter">
                Use matching keys from the same Stripe account: pk_* on the frontend and sk_* as STRIPE_SECRET_KEY on the backend.
              </p>
              <p className="text-sm text-yellow-600 font-inter">
                The Stripe publishable key is required to process payments.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <CheckoutHeader />
      <div className="flex-1 flex items-stretch bg-white py-10">
        <div className="flex-1 max-w-6xl mx-auto px-4 lg:px-6">
          <Elements stripe={stripePromise} options={options}>
            <CheckoutForm
              isNavigatingToSuccessRef={isNavigatingToSuccessRef}
              clientSecret={options.clientSecret}
              initialAmount={initialAmount}
            />
          </Elements>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
