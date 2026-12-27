'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import Products from '../../data/products.json';
import { useCart } from '../../context/CartContext';
import { getMaxAvailableQuantity } from '../../utils/inventory';
import { getProductsWithQuantities, getDefaultCaseAndColor } from '../../utils/createyours/helpers';
import { calculatePinsPrice, calculateTotalPrice, groupPinsForBreakdown } from '../../utils/createyours/priceCalculations';
import { getCaseImages } from '../../utils/createyours/caseImages';
import { normalizeImagePath } from '../../utils/imagePath';
import { useInventoryCheck } from './useInventoryCheck';
import { checkPinInventory, scrollToElement } from '../../utils/createyours/pinSelection';
import { getCharmInventoryState } from '../../utils/charmInventory';
import { 
  validateCaseInventory, 
  validateCharmInventory, 
  createDesignImage, 
  preparePinsDetails, 
  createCartProducts,
} from '../../utils/createyours/cartHelpers';
import { CUSTOM_TEXT_COLOR, CUSTOM_TEXT_SIZE, MAX_TEXT_LENGTH } from '../../data/constants';

export const useCreateYours = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addToCart, cart } = useCart();
  
  // State
  const [selectedCategory, setSelectedCategory] = useState("");
  const [pins, setPins] = useState([]);
  const [mobileSubCategory, setMobileSubCategory] = useState('all');
  
  const defaultValues = getDefaultCaseAndColor(searchParams);
  const [selectedCaseType, setSelectedCaseType] = useState(defaultValues.caseType);
  const [selectedColor, setSelectedColor] = useState(defaultValues.color);
  const [selectedCaseImage, setSelectedCaseImage] = useState(defaultValues.image);
  const [selectedPins, setSelectedPins] = useState([]);
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(false);
  const [isCaseDropdownOpen, setIsCaseDropdownOpen] = useState(true);
  const [isCharmsDropdownOpen, setIsCharmsDropdownOpen] = useState(false);
  const [isAddTextDropdownOpen, setIsAddTextDropdownOpen] = useState(false);
  // Initialize with safe default for SSR (assume desktop, will be updated on mount)
  const [isMobile, setIsMobile] = useState(false);
  const [mobileCurrentStep, setMobileCurrentStep] = useState(null);
  const [quantity, setQuantity] = useState(0);
  const [customText, setCustomText] = useState('');
  const [customTextError, setCustomTextError] = useState('');
  const [customTextAdded, setCustomTextAdded] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedModalImage, setSelectedModalImage] = useState(0);
  const [showDescriptionModal, setShowDescriptionModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [pendingAddToCart, setPendingAddToCart] = useState(false);
  const [showTermsError, setShowTermsError] = useState(false);
  const [showAddTextModal, setShowAddTextModal] = useState(false);
  const [isCaseImageLoading, setIsCaseImageLoading] = useState(false);
  // Pop-up shown when a shopper clicks a charm that has run out
  const [charmAlert, setCharmAlert] = useState('');
  const caseDropdownRef = useRef(null);
  const preloadedCaseImagesRef = useRef(new Set());
  const hasCompletedInitialCaseLoadRef = useRef(false);
  
  const productsWithQuantities = useMemo(() => getProductsWithQuantities(), [cart]);
  const selectedCase = productsWithQuantities.cases.find(c => c.type === selectedCaseType);

  const preloadCaseImage = useCallback((imagePath) => {
    if (typeof window === 'undefined' || !imagePath) return;
    const normalizedPath = normalizeImagePath(imagePath);
    if (!normalizedPath || preloadedCaseImagesRef.current.has(normalizedPath)) return;

    const img = new window.Image();
    img.decoding = 'async';
    img.src = normalizedPath;
    preloadedCaseImagesRef.current.add(normalizedPath);
  }, []);
  
  // Use inventory check hook
  const {
    inventoryMessage,
    inventoryType,
    quantityError,
    charmInventoryError,
    setInventoryMessage,
    setInventoryType,
    setQuantityError,
    setCharmInventoryError,
    checkQuantityIncrement
  } = useInventoryCheck({
    selectedCaseType,
    selectedColor,
    selectedPins,
    quantity,
    cart,
    selectedCategory,
    selectedCase
  });

  // Scroll to top when component mounts or route changes (client-side only)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname]);

  // Update case and color when URL params change
  useEffect(() => {
    const caseParam = searchParams?.get('case');
    const colorParam = searchParams?.get('color');
    
    if (caseParam) {
      const caseFromParam = Products.cases.find(c => c.type === caseParam);
      if (caseFromParam) {
        setSelectedCaseType(caseFromParam.type);
        
        if (colorParam) {
          const colorData = caseFromParam.colors.find(c => c.color === colorParam && !c.hidden);
          if (colorData) {
            setIsCaseImageLoading(true);
            setSelectedColor(colorData.color);
            setSelectedCaseImage(colorData.image);
            return;
          }
        }
        
        if (caseFromParam.colors && caseFromParam.colors.length > 0) {
          const firstColor = caseFromParam.colors[0];
          setIsCaseImageLoading(true);
          setSelectedColor(firstColor.color);
          setSelectedCaseImage(firstColor.image);
        }
      }
    }
  }, [searchParams]);

  // Handle case type selection
  const handleCaseTypeSelection = (caseType) => {
    setSelectedCaseType(caseType);
    const productsWithQuantities = getProductsWithQuantities();
    const selectedCase = productsWithQuantities.cases.find(c => c.type === caseType);
    if (selectedCase && selectedCase.colors.length > 0) {
      const availableColor = selectedCase.colors.find(c => 
        !c.hidden && (c.quantity === undefined || c.quantity > 0)
      ) || selectedCase.colors[0];
      const nextImage = availableColor.image;
      const isImageChanging = nextImage && nextImage !== selectedCaseImage;
      if (isImageChanging) {
        setIsCaseImageLoading(true);
      }
      setSelectedColor(availableColor.color);
      setSelectedCaseImage(nextImage);
    }
    if (isMobile) {
      setMobileCurrentStep(null);
    }
  };

  // Handle color selection
  const handleColorSelection = (color, image) => {
    const isImageChanging = image && image !== selectedCaseImage;
    if (isImageChanging) {
      setIsCaseImageLoading(true);
    }
    setSelectedColor(color);
    setSelectedCaseImage(image);
    if (isMobile) {
      setMobileCurrentStep(null);
    }
  };

  const handleCaseImageLoaded = useCallback(() => {
    hasCompletedInitialCaseLoadRef.current = true;
    setIsCaseImageLoading(false);
  }, []);

  const addPinToCanvasWithRetry = useCallback(async (pinWithCategory) => {
    if (typeof window === 'undefined') return false;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (window.addPinToCanvas) {
        const added = await window.addPinToCanvas(pinWithCategory);
        if (added !== false) return true;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    return false;
  }, []);

  // Handle pin selection from PinSelector
  const handlePinSelection = useCallback(async (pin) => {
    const { canAdd, errorMessage, pinWithCategory } = checkPinInventory(
      pin, 
      cart, 
      selectedPins, 
      selectedCategory
    );
    
    const { isUnavailable } = getCharmInventoryState(pin, { selectedCategory, selectedPins, cart });

    if (!canAdd || isUnavailable) {
      const charmName = pin.name || 'this charm';
      const message = errorMessage
        || `Sorry, ${charmName} is out of stock right now, so you can't add any more to your design.`;
      setCharmInventoryError(charmName);
      // Show a pop-up straight away, where the shopper clicked (mobile overlay stays open)
      setCharmAlert(message);
      return false;
    }

    const addedToCanvas = await addPinToCanvasWithRetry(pinWithCategory);
    if (!addedToCanvas) {
      setInventoryMessage('Canvas is still loading. Please try again in a moment.');
      setInventoryType('error');
      return false;
    }
    
    setCharmInventoryError('');
    
    // Close mobile overlay after pin is on the canvas
    if (isMobile) {
      setMobileCurrentStep(null);
    } else {
      scrollToElement('.happy-card', { block: 'center' });
    }
    return true;
  }, [isMobile, cart, selectedPins, selectedCategory, addPinToCanvasWithRetry, setCharmInventoryError, setInventoryMessage, setInventoryType]);

  // Handle navigation from other pages
  // Note: Next.js doesn't support location.state like React Router
  // If you need to pass selectedPin, use query parameters or other state management
  useEffect(() => {
    // Check for selectedPin in query params as fallback
    const selectedPinParam = searchParams?.get('selectedPin');
    if (selectedPinParam) {
      try {
        const selectedPin = JSON.parse(decodeURIComponent(selectedPinParam));
        const pinWithCategory = {
          ...selectedPin,
          category: selectedPin.category || selectedCategory || 'colorful'
        };
        setTimeout(() => {
          if (typeof window !== 'undefined' && window.addPinToCanvas) {
            window.addPinToCanvas(pinWithCategory);
          }
        }, 1000);
        // Remove query param after processing
        const newSearchParams = new URLSearchParams(searchParams?.toString() || '');
        newSearchParams.delete('selectedPin');
        const newUrl = `${pathname}${newSearchParams.toString() ? '?' + newSearchParams.toString() : ''}`;
        router.replace(newUrl);
      } catch (e) {
        console.warn('Failed to parse selectedPin from query params:', e);
      }
    }
  }, [searchParams, selectedCategory, pathname, router]);

  // When category changes, update pins from Products
  useEffect(() => {
    if (selectedCategory) {
      if (selectedCategory === 'flags') {
        setPins((Products.pins.flags || []).filter((pin) => !pin.hidden));
      } else {
        setPins((Products.pins[selectedCategory] || []).filter((pin) => !pin.hidden));
      }
    }
    setMobileSubCategory('all');
  }, [selectedCategory]);

  // Update color when case type changes
  useEffect(() => {
    if (Products.cases.length > 0) {
      const defaultCase = Products.cases.find(c => c.type === selectedCaseType) || Products.cases[0];
      if (defaultCase && defaultCase.colors.length > 0) {
        const hasCurrentColorInCase = defaultCase.colors.some(c => c.color === selectedColor);
        if (hasCurrentColorInCase) return;

        const defaultColor = defaultCase.colors[0];
        const isImageChanging = defaultColor.image && defaultColor.image !== selectedCaseImage;
        if (isImageChanging) {
          setIsCaseImageLoading(true);
        }
        setSelectedColor(defaultColor.color);
        setSelectedCaseImage(defaultColor.image);
      }
    }
  }, [selectedCaseType, selectedColor, selectedCaseImage]);

  // Preload a small subset of alternate colors after first case image settles.
  // This avoids hurting initial LCP by downloading too many images too early.
  useEffect(() => {
    if (!hasCompletedInitialCaseLoadRef.current) return;
    const currentCase = Products.cases.find(c => c.type === selectedCaseType);
    if (!currentCase?.colors?.length) return;
    const alternateImages = currentCase.colors
      .map((colorOption) => colorOption.image)
      .filter((imagePath) => imagePath && imagePath !== selectedCaseImage)
      .slice(0, 2);

    const preloadTask = () => {
      alternateImages.forEach((imagePath) => preloadCaseImage(imagePath));
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(preloadTask, { timeout: 1000 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = setTimeout(preloadTask, 250);
    return () => clearTimeout(timeoutId);
  }, [selectedCaseType, selectedCaseImage, preloadCaseImage]);

  // Handle quantity increment with inventory check
  const handleIncrementQuantity = () => {
    if (checkQuantityIncrement(quantity)) {
      setQuantity(quantity + 1);
      setQuantityError('');
      setCharmInventoryError('');
      setInventoryMessage('');
    }
  };

  // Handle quantity decrement
  const handleDecrementQuantity = () => {
    if (quantity > 0) {
      setQuantity(quantity - 1);
      setQuantityError('');
      setCharmInventoryError('');
      setInventoryMessage('');
    }
  };

  // Handle adding text on mobile
  const handleMobileAddText = () => {
    if (!customText.trim()) {
      setCustomTextError('Please enter the text you want to add.');
      return false;
    }

    if (typeof window !== 'undefined' && window.addTextToCanvas) {
      window.addTextToCanvas(customText.trim(), {
        fill: CUSTOM_TEXT_COLOR,
        fontSize: CUSTOM_TEXT_SIZE,
      });
      setCustomTextAdded(true);
      setCustomTextError('');
      setTimeout(() => {
        setIsAddTextDropdownOpen(false);
      }, 500);
      return true;
    } else {
      setCustomTextError('Canvas is still loading. Please try again in a moment.');
      return false;
    }
  };

  // Calculate prices
  const caseBasePrice = selectedCase?.basePrice || 0;
  const selectedColorData = selectedCase?.colors?.find(c => c.color === selectedColor);
  const caseImages = getCaseImages(selectedColorData, selectedCase);
  const pinsPrice = calculatePinsPrice(selectedPins);
  const totalPrice = calculateTotalPrice(caseBasePrice, pinsPrice, quantity);
  const groupedPinsList = groupPinsForBreakdown(selectedPins);

  // Handle add to cart
  const handleAddToCart = () => {
    if (!agreedToTerms) {
      setShowTermsError(true);
      setPendingAddToCart(true);
      return;
    }
    
    setShowTermsError(false);
    executeAddToCart();
  };

  // Execute the actual add to cart action
  const executeAddToCart = async () => {
    const effectiveQuantity = Math.max(quantity, 1);
    
    // Validate case inventory
    const caseValidation = validateCaseInventory(
      selectedCaseType, 
      selectedColor, 
      cart, 
      effectiveQuantity, 
      selectedCase
    );
    
    if (!caseValidation.valid) {
      setInventoryMessage(caseValidation.errorMessage);
      setInventoryType('error');
      if (caseValidation.maxAvailable !== undefined) {
        setQuantity(caseValidation.maxAvailable > 0 ? caseValidation.maxAvailable : 0);
      }
      return;
    }
    
    // Validate charm inventory
    const charmValidation = validateCharmInventory(selectedPins, cart, effectiveQuantity, selectedCategory);
    if (!charmValidation.valid) {
      setInventoryMessage(charmValidation.errorMessage);
      setInventoryType('error');
      return;
    }
    
    // Get the case image
    const caseImageToUse = selectedCaseImage || selectedColorData?.image || selectedCase?.images?.[0];
    const finalCaseImage = caseImageToUse || '';
    const normalizedCaseImage = finalCaseImage ? normalizeImagePath(finalCaseImage) : '';
    
    // Capture the live preview so the basket matches Create Yours exactly
    let previewDataURL = null;
    let canvasImageDataURL = null;
    let compositeOptions = { width: 270, height: 350, objectPositionY: 0.45 };
    if (typeof window !== 'undefined') {
      if (customTextAdded && customText.trim() && window.ensureTextOnCanvas) {
        window.ensureTextOnCanvas(customText.trim(), {
          fill: CUSTOM_TEXT_COLOR,
          fontSize: CUSTOM_TEXT_SIZE,
        });
        await new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        });
      }
      if (window.getDesignPreviewDataURL) {
        previewDataURL = await window.getDesignPreviewDataURL();
      }
      if (window.getDesignImageDataURL) {
        canvasImageDataURL = window.getDesignImageDataURL();
      }
      if (window.getDesignCompositeOptions) {
        compositeOptions = window.getDesignCompositeOptions();
      }
    }
    
    const designImage = await createDesignImage(
      normalizedCaseImage,
      canvasImageDataURL,
      compositeOptions,
      previewDataURL
    );
    
    // Prepare pins details
    const pinsDetails = preparePinsDetails(selectedPins, selectedCategory);
    
    // Create cart products
    const { caseProduct } = createCartProducts({
      selectedCase,
      selectedCaseType,
      selectedColor,
      selectedCaseImage,
      selectedPins,
      caseBasePrice,
      quantity: effectiveQuantity,
      designImage,
      normalizedCaseImage,
      pinsDetails,
      selectedCategory,
      customText: customTextAdded ? customText : '',
    });
    
    // Add to cart (charms live on the case row only)
    addToCart(caseProduct);
    
    // Clear canvas and reset design state
    if (typeof window !== 'undefined' && window.clearCanvas) {
      window.clearCanvas();
    }
    setSelectedPins([]);
    setQuantity(0);
    setCustomText('');
    setCustomTextAdded(false);
  };

  // Handle pin selection callback from Canvas
  const handlePinSelect = useCallback((imgInstance) => {
    if (imgInstance && imgInstance.pinData) {
      setSelectedPins(prev => [...prev, { imgInstance, pin: imgInstance.pinData }]);
    }
  }, []);

  // Handle pin removal callback from Canvas
  const handlePinRemove = useCallback((removedPin) => {
    setSelectedPins(prev => prev.filter(p => p.imgInstance !== removedPin));
    setCharmInventoryError('');
  }, [setCharmInventoryError]);

  const handlePinRemoveFromList = useCallback((imgInstance) => {
    if (typeof window !== 'undefined' && window.removePinFromCanvas) {
      window.removePinFromCanvas(imgInstance);
      return;
    }
    handlePinRemove(imgInstance);
  }, [handlePinRemove]);

  // Track screen size changes with media query events (fewer updates than resize)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const handleMediaChange = (event) => {
      setIsMobile(event.matches);
    };

    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleMediaChange);

    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, []);

  // Close add text dropdown when mobile step overlays are opened
  useEffect(() => {
    if (isMobile && mobileCurrentStep !== null) {
      setIsAddTextDropdownOpen(false);
    }
  }, [mobileCurrentStep, isMobile]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e) => {
      if (caseDropdownRef.current && !caseDropdownRef.current.contains(e.target)) {
        setIsCaseDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return {
    // State
    selectedCategory,
    setSelectedCategory,
    pins,
    mobileSubCategory,
    setMobileSubCategory,
    selectedCaseType,
    selectedColor,
    selectedCaseImage,
    selectedPins,
    showPriceBreakdown,
    setShowPriceBreakdown,
    isCaseDropdownOpen,
    setIsCaseDropdownOpen,
    isCharmsDropdownOpen,
    setIsCharmsDropdownOpen,
    isAddTextDropdownOpen,
    setIsAddTextDropdownOpen,
    isMobile,
    mobileCurrentStep,
    setMobileCurrentStep,
    quantity,
    setQuantity,
    customText,
    setCustomText,
    customTextError,
    setCustomTextError,
    customTextAdded,
    setCustomTextAdded,
    showImageModal,
    setShowImageModal,
    selectedModalImage,
    setSelectedModalImage,
    showDescriptionModal,
    setShowDescriptionModal,
    showTermsModal,
    setShowTermsModal,
    agreedToTerms,
    setAgreedToTerms,
    pendingAddToCart,
    setPendingAddToCart,
    showTermsError,
    setShowTermsError,
    showAddTextModal,
    setShowAddTextModal,
    isCaseImageLoading,
    
    // Computed values
    productsWithQuantities,
    selectedCase,
    caseBasePrice,
    selectedColorData,
    caseImages,
    pinsPrice,
    totalPrice,
    groupedPinsList,
    cart,
    
    // Inventory
    inventoryMessage,
    inventoryType,
    quantityError,
    charmInventoryError,
    charmAlert,
    setCharmAlert,
    
    // Handlers
    handleCaseTypeSelection,
    handleColorSelection,
    handleCaseImageLoaded,
    handlePinSelection,
    handleIncrementQuantity,
    handleDecrementQuantity,
    handleMobileAddText,
    handleAddToCart,
    executeAddToCart,
    handlePinSelect,
    handlePinRemove,
    handlePinRemoveFromList,
    
    // Navigation
    router,
  };
};
