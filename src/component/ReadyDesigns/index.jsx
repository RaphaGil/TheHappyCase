'use client';

import React from 'react';
import { useCart } from '@/context/CartContext';
import { useInventoryReady } from '@/hooks/useInventoryReady';
import { normalizeImagePath } from '@/utils/imagePath';
import { getReadyDesignStock, readyDesigns, toCartItem } from '@/utils/readyDesigns';

/** Grid of fixed-price designs that go straight into the basket. */
const ReadyDesigns = ({ slugs, headingAs: Heading = 'h2' }) => {
  const { cart, addToCart } = useCart();
  useInventoryReady(); // re-render once stock has loaded
  const designs = slugs ? slugs.map((slug) => readyDesigns.find((d) => d.slug === slug)) : readyDesigns;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
      {designs.map((design) => {
        const stock = getReadyDesignStock(design, cart);
        return (
          <li key={design.slug} className="card-happy flex flex-col overflow-hidden">
            <div className="relative aspect-[3/4] bg-white p-3 sm:p-5">
              <img
                src={normalizeImagePath(design.image)}
                alt={`${design.name} passport case with ${design.pins.map((p) => p.name).join(', ')} charms`}
                className={`h-full w-full object-contain ${stock === 'soldOut' ? 'opacity-40' : ''}`}
                loading="lazy"
                decoding="async"
                width="450"
                height="600"
              />
              {stock === 'soldOut' && (
                <span className="absolute left-3 top-3 rounded-full bg-gray-900/80 px-3 py-1 text-xs font-semibold text-white font-inter">
                  Sold out
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col border-t border-[#30279f]/5 p-3.5 sm:p-5">
              <div className="flex items-baseline justify-between gap-2">
                <Heading className="font-brand text-lg text-[#30279f] sm:text-xl">{design.name}</Heading>
                <p className="text-base font-semibold text-gray-900 font-inter">£{design.price.toFixed(2)}</p>
              </div>
              <p className="mt-1 text-sm text-gray-600 font-inter">{design.description}</p>
              <p className="mb-4 mt-2 text-xs text-gray-500 font-inter">
                {design.caseLabel}, {design.pins.length} charms
              </p>
              <button
                type="button"
                onClick={() => addToCart(toCartItem(design))}
                disabled={stock !== 'available'}
                aria-label={`Add ${design.name} design to cart`}
                className="btn-happy btn-sunny mt-auto w-full px-3 py-2.5 text-sm font-inter disabled:cursor-not-allowed disabled:opacity-50"
              >
                {stock === 'soldOut' ? 'Sold out' : stock === 'inBasket' ? 'No more in stock' : 'Add to Cart'}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default ReadyDesigns;
