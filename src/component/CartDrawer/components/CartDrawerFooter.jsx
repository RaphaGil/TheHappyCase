'use client';

import React, { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import {
  CASE_REQUIRED,
  UK_DELIVERY_GBP,
  UK_EXPRESS_DELIVERY_GBP,
  US_DELIVERY_MORE_CASES_GBP,
  US_DELIVERY_ONE_CASE_GBP,
  US_EXPRESS_DELIVERY_GBP,
  hasCase,
} from '@/utils/shipping';

const CartDrawerFooter = ({ totalPrice, formatPrice, cartLength, onClose }) => {
  const router = useRouter();
  const { cart } = useCart();
  const canCheckout = hasCase(cart);
  const [showDelivery, setShowDelivery] = useState(false);
  const pathname = usePathname();

  const handleContinueShopping = () => {
    onClose();
    // If on Create Yours page, refresh it
    if (pathname === '/custom-passport-holder' || pathname === '/custom-passport') {
      setTimeout(() => {
        window.location.reload();
      }, 100);
    }
  };

  const handleCheckout = () => {
    onClose();
    router.push(canCheckout ? '/checkout' : '/passport-cases/economy');
  };

  // Nothing to summarise when the basket is empty; the empty state has its own buttons
  if (cartLength === 0) return null;

  return (
    <div className="flex-shrink-0 border-t border-[#30279f]/10 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-8px_24px_rgba(48,39,159,0.06)]">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-base font-semibold text-gray-900 font-inter">
          Total{' '}
          <button
            type="button"
            onClick={() => setShowDelivery((open) => !open)}
            aria-expanded={showDelivery}
            aria-controls="basket-delivery-info"
            className="ml-1 text-sm font-medium text-[#30279f] underline underline-offset-2 hover:text-[#1f1878]"
          >
            plus delivery
          </button>
        </p>
        <p className="text-xl font-semibold tabular-nums text-gray-900 font-inter">{formatPrice(totalPrice)}</p>
      </div>

      {showDelivery && (
        <dl id="basket-delivery-info" className="mt-3 space-y-3 rounded-2xl bg-[#eef0ff] px-4 py-3 text-sm text-gray-800 font-inter">
          <div>
            <dt className="font-semibold text-[#30279f]">United Kingdom</dt>
            <dd>£{UK_DELIVERY_GBP} per order, arrives in 3–5 business days after dispatch</dd>
            <dd>£{UK_EXPRESS_DELIVERY_GBP.toFixed(2)} for next business day delivery, arrives 1 business day after dispatch</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#30279f]">United States</dt>
            <dd>
              £{US_DELIVERY_ONE_CASE_GBP} for one case, £{US_DELIVERY_MORE_CASES_GBP} for two or more. Arrives in 10–15 business days after dispatch.
            </dd>
            <dd>£{US_EXPRESS_DELIVERY_GBP} for express delivery, arrives in 3–4 business days after dispatch</dd>
            <dd className="mt-1">All taxes and fees included, nothing extra to pay.</dd>
          </div>
        </dl>
      )}

      {!canCheckout && (
        <p className="mt-3 rounded-2xl bg-[#fff8d6] px-4 py-3 text-sm text-gray-800 font-inter" role="status">
          {CASE_REQUIRED}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2.5">
        <button
          className="btn-happy w-full py-3.5 text-[15px] font-inter"
          disabled={cartLength === 0}
          onClick={handleCheckout}
        >
          {canCheckout ? (
            <>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              Checkout securely
            </>
          ) : (
            'Choose a passport case'
          )}
        </button>
        <button className="btn-happy btn-soft w-full py-3 text-sm font-inter" onClick={handleContinueShopping}>
          Continue shopping
        </button>
      </div>
    </div>
  );
};

export default CartDrawerFooter;

