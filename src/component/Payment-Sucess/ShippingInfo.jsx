import React from 'react';
import { US_FEES_INCLUDED, isExpress } from '@/utils/shipping';

const ShippingInfo = ({ customerInfo }) => {
  const hasName = customerInfo && (customerInfo.name || customerInfo.surname);
  const isUS = customerInfo?.address?.country === 'US';
  let estimate = '3-5 business days after dispatch';
  const express = isExpress(customerInfo?.deliveryMethod);
  if (isUS) estimate = express ? '3-4 business days after dispatch' : '10-15 business days after dispatch';
  else if (express) estimate = '1 business day after dispatch';
  const fullName = hasName
    ? [customerInfo.name, customerInfo.surname].filter(Boolean).join(' ')
    : '';

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 md:p-8">
      <h2 className="text-xl md:text-2xl font-semibold mb-6 text-gray-900" style={{fontFamily: "'Poppins', sans-serif"}}>
        Shipping Information
      </h2>
      
      {hasName && (
        <div className="space-y-4 mb-6">
          <div className="py-2 border-b border-gray-100">
            <span className="text-gray-600 font-medium font-inter block mb-1">Name:</span>
            <p className="text-gray-900 font-inter">{fullName}</p>
          </div>
          {customerInfo.email && (
            <div className="py-2 border-b border-gray-100">
              <span className="text-gray-600 font-medium font-inter block mb-1">Email:</span>
              <p className="text-gray-900 font-inter">{customerInfo.email}</p>
            </div>
          )}
          {customerInfo.phone && (
            <div className="py-2 border-b border-gray-100">
              <span className="text-gray-600 font-medium font-inter block mb-1">Phone:</span>
              <p className="text-gray-900 font-inter">{customerInfo.phone}</p>
            </div>
          )}
          {customerInfo.address && customerInfo.address.line1 && (
            <div className="py-2">
              <span className="text-gray-600 font-medium font-inter block mb-1">Address:</span>
              <p className="text-gray-900 font-inter">
                {customerInfo.address.line1}
                {customerInfo.address.line2 && <><br />{customerInfo.address.line2}</>}
                <br />
                {[customerInfo.address.city, customerInfo.address.state, customerInfo.address.postal_code].filter(Boolean).join(' ')}
                <br />
                {customerInfo.address.country}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 p-4 md:p-5 bg-blue-50 rounded-lg border border-blue-100">
        <h3 className="font-semibold text-blue-900 mb-2 font-inter">What's Next?</h3>
        <p className="text-sm md:text-base text-blue-800 mb-3 font-inter">
          Your order will be processed within 2-3 business days. 
          You will receive a shipping confirmation email with tracking details 
          once your items are dispatched.
        </p>
        <p className="text-sm md:text-base text-blue-800 font-inter">
          <strong>Estimated delivery:</strong> {estimate}
        </p>
        {isUS && <p className="mt-3 text-sm md:text-base text-blue-800 font-inter">{US_FEES_INCLUDED}</p>}
      </div>
    </div>
  );
};

export default ShippingInfo;
