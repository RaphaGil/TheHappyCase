'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DELIVERY_COUNTRIES, US_FEES_INCLUDED } from '@/utils/shipping';
import { US_STATES } from '@/data/usStates';

const CustomerInfoForm = ({ customerInfo, onInputChange, isAuthenticated, authenticatedEmail, onSignIn, onSignOut, showNameErrors = false, disableCountry = false, deliveryOptions = [] }) => {
  const router = useRouter();
  const isUS = customerInfo.address?.country === 'US';
  const [showLoginDropdown, setShowLoginDropdown] = useState(false);
  const dropdownRef = useRef(null);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowLoginDropdown(false);
      }
    };

    if (showLoginDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showLoginDropdown]);
  
  const handleSignInClick = () => {
    setShowLoginDropdown(true);
  };

  const handleConfirmLogin = () => {
    setShowLoginDropdown(false);
    // Navigate to login page with return URL to come back to checkout
    router.push('/login?redirect=/checkout');
  };

  const handleCancelLogin = () => {
    setShowLoginDropdown(false);
  };

  const sanitizeName = (value) => value.replace(/[^A-Za-zÀ-ÿ\s'-]/g, '');
  const sanitizeAddress = (value) => value.replace(/[^A-Za-z0-9À-ÿ\s.,#'/-]/g, '');
  const sanitizePhone = (value) => value.replace(/[^\d+\s()-]/g, '');

  const handleSanitizedChange = (event, sanitizer) => {
    const { name, value } = event.target;
    const sanitized = sanitizer(value);
    if (sanitized === customerInfo[name]?.toString()) return;
    onInputChange({
      ...event,
      target: {
        ...event.target,
        name,
        value: sanitized,
      },
    });
  };
  
  return (
    <div className="space-y-4 ">
        <h3 className="text-md text-gray-900 mb-4 font-bold font-inter">
       Contact
      </h3>
      {!isAuthenticated ? (
        <div>
          <div className="flex items-center justify-between mb-1.5 relative">
            <label className="block text-sm text-gray-500 font-normal font-inter">
              Email Address *
            </label>
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={handleSignInClick}
                className="text-xs text-gray-600 hover:text-gray-900 font-normal font-inter underline"
              >
                Sign In
              </button>
              
              {/* Login Confirmation Dropdown */}
              {showLoginDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-sm shadow-lg z-50">
                  <div className="p-3">
                    <p className="text-sm text-gray-700 font-normal font-inter mb-3">
                      Do you want to sign in?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmLogin}
                        className="btn-happy btn-soft flex-1 px-3 py-1.5 text-xs font-inter"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelLogin}
                        className="flex-1 px-3 py-1.5 text-xs font-normal font-inter border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          <input
            type="email"
            name="email"
            value={customerInfo.email}
            onChange={onInputChange}
            required
            placeholder="your.email@example.com"
            className="w-full px-3 py-2 border border-gray-200 rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base"
            style={{ fontSize: '16px' }}
          />
          <p className="mt-1 text-xs text-gray-500 font-normal font-inter">
            We'll send your order confirmation to this email
          </p>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm text-gray-500 font-normal font-inter">
              Email Address *
            </label>
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs text-gray-600 hover:text-gray-900 font-normal font-inter underline"
            >
              Sign Out
            </button>
          </div>
          <div className="w-full px-3 py-2 border border-gray-200 rounded-sm bg-gray-50 text-gray-900 font-normal font-inter text-sm">
            {authenticatedEmail}
          </div>
          <p className="mt-1 text-xs text-gray-500 font-normal font-inter">
            Signed in as {authenticatedEmail}
          </p>
        </div>
      )}
      <div>
        <label className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
          Phone Number *
        </label>
        <input
          type="tel"
          name="phone"
          value={customerInfo.phone ?? ''}
          onChange={(e) => handleSanitizedChange(e, sanitizePhone)}
          required
          autoComplete="tel"
          inputMode="tel"
          placeholder={isUS ? 'e.g. 212 555 0100' : 'e.g. 07123 456789'}
          aria-required="true"
          maxLength={20}
          className={`w-full px-3 py-2 border rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base ${
 showNameErrors && String(customerInfo.phone || '').replace(/\D/g, '').length < 10 ? 'border-red-400' : 'border-gray-200'
 }`}
          style={{ fontSize: '16px' }}
        />
        {showNameErrors && String(customerInfo.phone || '').replace(/\D/g, '').length < 10 && (
          <p className="mt-1 text-xs text-red-600 font-normal font-inter">Phone number is required</p>
        )}
      </div>
      <h3 className="text-md text-gray-900 mb-4 font-bold font-inter">
        Delivery
      </h3>

      <div>
        <label htmlFor="checkout-country" className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
          Country *
        </label>
        <select
          id="checkout-country"
          name="address.country"
          value={customerInfo.address?.country}
          onChange={onInputChange}
          disabled={disableCountry}
          required
          autoComplete="country"
          className="w-full px-3 py-2 border border-gray-200 rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base"
          style={{ fontSize: '16px' }}
        >
          <option value="" disabled>Choose your country</option>
          {DELIVERY_COUNTRIES.map(({ code, name }) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
        {deliveryOptions.length > 0 && (
          <fieldset className="mt-3 space-y-2" disabled={disableCountry}>
            <legend className="mb-1.5 text-sm text-gray-500 font-inter">Delivery option *</legend>
            {deliveryOptions.map(({ id, name, time, price }) => (
              <label
                key={id}
                className={`flex cursor-pointer items-center gap-3 rounded-sm border px-3 py-2.5 font-inter ${
                  customerInfo.deliveryMethod === id ? 'border-[#30279f] bg-[#eef0ff]' : 'border-gray-200 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryMethod"
                  value={id}
                  checked={customerInfo.deliveryMethod === id}
                  onChange={onInputChange}
                  className="h-4 w-4 flex-shrink-0 accent-[#30279f]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-gray-900">{name}</span>
                  <span className="block text-xs text-gray-600">{time}</span>
                </span>
                <span className="text-sm font-medium text-gray-900">£{price.toFixed(2)}</span>
              </label>
            ))}
          </fieldset>
        )}
        {isUS && (
          <p className="mt-2 rounded-sm bg-[#eef0ff] px-3 py-2 text-sm text-[#30279f] font-inter" role="status">
            {US_FEES_INCLUDED}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
   
          <div>
          <label className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
            Name *
          </label>
          <input
            type="text"
            name="name"
            value={customerInfo.name ?? ''}
            onChange={(e) => handleSanitizedChange(e, sanitizeName)}
            required
            autoComplete="given-name"
            placeholder="First name"
            aria-required="true"
            maxLength={30}
            className={`w-full px-3 py-2 border rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base ${
 showNameErrors && !String(customerInfo.name || '').trim() ? 'border-red-400' : 'border-gray-200'
 }`}
            style={{ fontSize: '16px' }}
          />
          {showNameErrors && !String(customerInfo.name || '').trim() && (
            <p className="mt-1 text-xs text-red-600 font-normal font-inter">Name is required</p>
          )}
          </div>
          <div>
           <label className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
           Surname *
          </label>
          <input
            type="text"
            name="surname"
            value={customerInfo.surname ?? ''}
            onChange={(e) => handleSanitizedChange(e, sanitizeName)}
            required
            autoComplete="family-name"
            placeholder="Surname"
            aria-required="true"
            maxLength={30}
            className={`w-full px-3 py-2 border rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base ${
 showNameErrors && !String(customerInfo.surname || '').trim() ? 'border-red-400' : 'border-gray-200'
 }`}
            style={{ fontSize: '16px' }}
          />
          {showNameErrors && !String(customerInfo.surname || '').trim() && (
            <p className="mt-1 text-xs text-red-600 font-normal font-inter">Surname is required</p>
          )}
          </div>
    
        
      
      </div>

      <div>
        <label className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
          Address Line 1 *
        </label>
        <input
          type="text"
          name="address.line1"
          value={customerInfo.address?.line1 ?? ''}
          onChange={(e) => handleSanitizedChange(e, sanitizeAddress)}
          required
          className="w-full px-3 py-2 border border-gray-200 rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base"
          style={{ fontSize: '16px' }}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
          Address Line 2
        </label>
        <input
          type="text"
          name="address.line2"
          value={customerInfo.address?.line2 ?? ''}
          onChange={(e) => handleSanitizedChange(e, sanitizeAddress)}
          className="w-full px-3 py-2 border border-gray-200 rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base"
          style={{ fontSize: '16px' }}
        />
      </div>

      <div className={`grid grid-cols-1 gap-4 ${isUS ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        <div>
          <label className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
            City *
          </label>
          <input
            type="text"
            name="address.city"
            value={customerInfo.address?.city ?? ''}
            onChange={(e) => handleSanitizedChange(e, sanitizeAddress)}
            required
            className="w-full px-3 py-2 border border-gray-200 rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base"
            style={{ fontSize: '16px' }}
          />
        </div>
        
        <div>
          <label className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
            {isUS ? 'ZIP code *' : 'Postcode *'}
          </label>
          <input
            type="text"
            name="address.postal_code"
            value={customerInfo.address?.postal_code ?? ''}
            onChange={(e) => handleSanitizedChange(e, sanitizeAddress)}
            required
            className="w-full px-3 py-2 border border-gray-200 rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base"
            style={{ fontSize: '16px' }}
          />
        </div>
        
        {isUS && (
          <div>
            <label htmlFor="checkout-state" className="block text-sm text-gray-500 mb-1.5 font-normal font-inter">
              State *
            </label>
            <select
              id="checkout-state"
              name="address.state"
              value={customerInfo.address?.state ?? ''}
              onChange={onInputChange}
              required
              autoComplete="address-level1"
              className="w-full px-3 py-2 border border-gray-200 rounded-sm focus:outline-none focus:ring-2 focus:ring-yellow-100 focus:border-yellow-100 bg-white text-gray-900 placeholder-gray-400 font-normal font-inter text-base"
              style={{ fontSize: '16px' }}
            >
              <option value="">Choose</option>
              {US_STATES.map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerInfoForm;

