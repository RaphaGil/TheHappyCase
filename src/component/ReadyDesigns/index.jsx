'use client';

import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useInventoryReady } from '@/hooks/useInventoryReady';
import { normalizeImagePath } from '@/utils/imagePath';
import { getReadyDesignStock, readyDesigns, toCartItem } from '@/utils/readyDesigns';

const DesignCard = ({ design, headingAs: Heading }) => {
  const { cart, addToCart } = useCart();
  const [pickedColor, setPickedColor] = useState(null);

  const colours = design.colors.map((c) => ({ ...c, stock: getReadyDesignStock(design, c, cart) }));
  // Until the customer picks, show the design's own colour, or the first one in stock if that is sold out
  const own = colours.find((c) => c.color === design.color);
  const selected =
    colours.find((c) => c.color === pickedColor) ||
    (own.stock === 'soldOut' && colours.find((c) => c.stock !== 'soldOut')) ||
    own;
  const { stock } = selected;

  return (
    <li className="card-happy flex flex-col overflow-hidden">
      <div className="relative aspect-[3/4] bg-white p-3 sm:p-5">
        <img
          src={normalizeImagePath(selected.image)}
          alt={`${design.name} passport case in ${selected.name} with ${design.pins.map((p) => p.name).join(', ')} charms`}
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
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <Heading className="font-brand text-lg text-[#30279f] sm:text-xl">{design.name}</Heading>
          <p className="text-base font-semibold text-gray-900 font-inter">£{design.price.toFixed(2)}</p>
        </div>
        <p className="mt-1 text-sm text-gray-600 font-inter">{design.description}</p>
        <p className="mt-2 text-xs text-gray-500 font-inter">
          {design.caseLabel}, {design.pins.length} charms
        </p>
        <div className="mb-4 mt-3">
          <p className="mb-1.5 text-xs text-gray-700 font-inter">
            Colour: <span className="font-semibold">{selected.name}</span>
          </p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Case colour for ${design.name}`}>
            {colours.map((c) => {
              const soldOut = c.stock === 'soldOut';
              return (
                <button
                  key={c.color}
                  type="button"
                  onClick={() => setPickedColor(c.color)}
                  disabled={soldOut}
                  aria-pressed={c.color === selected.color}
                  aria-label={`${c.name}${soldOut ? ', sold out' : ''}`}
                  title={`${c.name}${soldOut ? ' (sold out)' : ''}`}
                  className={`relative h-6 w-6 overflow-hidden rounded-full border border-black/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#30279f] focus-visible:ring-offset-2 ${
                    c.color === selected.color ? 'ring-2 ring-[#30279f] ring-offset-2' : ''
                  } ${soldOut ? 'cursor-not-allowed opacity-40' : ''}`}
                  style={{ backgroundColor: c.color }}
                >
                  {soldOut && (
                    <span className="absolute left-1/2 top-1/2 h-[2px] w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-white" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          onClick={() => addToCart(toCartItem(design, selected))}
          disabled={stock !== 'available'}
          aria-label={`Add ${design.name} design to cart`}
          className="btn-happy btn-sunny mt-auto w-full px-3 py-2.5 text-sm font-inter disabled:cursor-not-allowed disabled:opacity-50"
        >
          {stock === 'soldOut' ? 'Sold out' : stock === 'inBasket' ? 'No more in stock' : 'Add to Cart'}
        </button>
      </div>
    </li>
  );
};

/** Grid of fixed-price designs that go straight into the basket. Pass `slugs` or `collection` to show only some. */
const ReadyDesigns = ({ slugs, collection, headingAs = 'h3' }) => {
  useInventoryReady(); // re-render once stock has loaded
  const designs = slugs
    ? slugs.map((slug) => readyDesigns.find((d) => d.slug === slug))
    : readyDesigns.filter((d) => (d.collection || 'colourful') === collection);

  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
      {designs.map((design) => (
        <DesignCard key={design.slug} design={design} headingAs={headingAs} />
      ))}
    </ul>
  );
};

export default ReadyDesigns;
