'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { UK_EXPRESS_DELIVERY_GBP, US_DELIVERY_MORE_CASES_GBP, US_DELIVERY_ONE_CASE_GBP, US_EXPRESS_DELIVERY_GBP, US_FEES_INCLUDED } from '@/utils/shipping';

const ShippingPolicy = () => {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-title text-gray-900 tracking-title mb-1 md:mb-2" style={{ fontFamily: "'Poppins', sans-serif" }}>
            Shipping Information
          </h1>
          <div className="w-16 sm:w-20 md:w-24 h-px bg-gray-200 mx-auto mb-4"></div>
          <p className="text-gray-600 max-w-3xl mx-auto mt-4 font-inter">
            We ship to the United Kingdom and the United States. If you&apos;d like to purchase from another country, please visit our{' '}
            <a
              href="https://www.etsy.com/shop/TheHappyCaseShop"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-gray-900 transition-colors"
            >
              Etsy shop.
            </a> Here&apos;s what you need to know about delivery times and shipping costs.
          </p>
         
         
        </div>

        <div className="max-w-4xl mx-auto md:px-6 py-16">
          <div className="space-y-8 font-inter">
            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Dispatch</h2>
              <p className="text-gray-600 font-normal">
                We dispatch orders within 2–3 business days.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Delivery Times</h2>
              <p className="text-gray-600 font-normal">
                <strong>United Kingdom:</strong> orders typically arrive within 3–5 business days after dispatch, or 1 business day after dispatch with next business day delivery.
              </p>
              <p className="mt-2 text-gray-600 font-normal">
                <strong>United States:</strong> orders typically arrive within 10–15 business days after dispatch, or 3–4 business days after dispatch with express delivery.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Shipping Cost</h2>
              <p className="text-gray-600 font-normal">
                <strong>United Kingdom:</strong> £3 per order, or £{UK_EXPRESS_DELIVERY_GBP.toFixed(2)} for next business day delivery.
              </p>
              <p className="mt-2 text-gray-600 font-normal">
                <strong>United States:</strong> £{US_DELIVERY_ONE_CASE_GBP} for one case, or £{US_DELIVERY_MORE_CASES_GBP} for two or more cases. Express delivery is £{US_EXPRESS_DELIVERY_GBP} per order.
              </p>
              <p className="mt-4 rounded-2xl bg-[#eef0ff] p-4 text-[#30279f]">
                <strong>Ordering from the USA?</strong> {US_FEES_INCLUDED}
              </p>
            </section>
            
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default ShippingPolicy;
