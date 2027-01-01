'use client';

import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useInventoryReady } from '@/hooks/useInventoryReady';
import { normalizeImagePath } from '@/utils/imagePath';
import {
  getReadyDesignStock,
  getReadySetStock,
  readyDesigns,
  readyDesignSets,
  toCartItem,
  toSetCartItems,
} from '@/utils/readyDesigns';

/** The design's colours with their stock, and the one to show. */
const useColour = (design, cart) => {
  const [pickedColor, setPickedColor] = useState(null);
  const colours = design.colors.map((c) => ({ ...c, stock: getReadyDesignStock(design, c, cart) }));
  // Until the customer picks, show the design's own colour, or the first one in stock if that is sold out
  const own = colours.find((c) => c.color === design.color);
  const selected =
    colours.find((c) => c.color === pickedColor) ||
    (own.stock === 'soldOut' && colours.find((c) => c.stock !== 'soldOut')) ||
    own;
  return { colours, selected, pick: setPickedColor };
};

const DesignPicture = ({ design, colour, soldOut }) => (
  <img
    src={normalizeImagePath(colour.image)}
    alt={`${design.name} passport case in ${colour.name} with ${design.pins.map((p) => p.name).join(', ')} charms`}
    className={`h-full w-full object-contain ${soldOut ? 'opacity-40' : ''}`}
    loading="lazy"
    decoding="async"
    width="450"
    height="600"
  />
);

const SoldOutBadge = () => (
  <span className="absolute left-3 top-3 rounded-full bg-gray-900/80 px-3 py-1 text-xs font-semibold text-white font-inter">
    Sold out
  </span>
);

const ColourPicker = ({ design, colours, selected, onPick, label = 'Colour' }) => (
  <div>
    <p className="mb-1.5 text-xs text-gray-700 font-inter">
      {label}: <span className="font-semibold">{selected.name}</span>
    </p>
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Case colour for ${design.name}`}>
      {colours.map((c) => {
        const soldOut = c.stock === 'soldOut';
        return (
          <button
            key={c.color}
            type="button"
            onClick={() => onPick(c.color)}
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
);

const CardDetails = ({ headingAs: Heading, name, price, description, info, stock, addLabel, onAdd, children }) => (
  <div className="flex flex-1 flex-col border-t border-[#30279f]/5 p-3.5 sm:p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
      <Heading className="font-brand text-lg text-[#30279f] sm:text-xl">{name}</Heading>
      <p className="text-base font-semibold text-gray-900 font-inter">£{price.toFixed(2)}</p>
    </div>
    <p className="mt-1 text-sm text-gray-600 font-inter">{description}</p>
    <p className="mt-2 text-xs text-gray-500 font-inter">{info}</p>
    <div className="mb-4 mt-3">{children}</div>
    <button
      type="button"
      onClick={onAdd}
      disabled={stock !== 'available'}
      aria-label={`Add ${name} design to cart`}
      className="btn-happy btn-sunny mt-auto w-full px-3 py-2.5 text-sm font-inter disabled:cursor-not-allowed disabled:opacity-50"
    >
      {stock === 'soldOut' ? 'Sold out' : stock === 'inBasket' ? 'No more in stock' : addLabel}
    </button>
  </div>
);

const DesignCard = ({ design, headingAs }) => {
  const { cart, addToCart } = useCart();
  const { colours, selected, pick } = useColour(design, cart);
  const { stock } = selected;

  return (
    <li className="card-happy flex flex-col overflow-hidden">
      <div className="relative aspect-[3/4] bg-white p-3 sm:p-5">
        <DesignPicture design={design} colour={selected} soldOut={stock === 'soldOut'} />
        {stock === 'soldOut' && <SoldOutBadge />}
      </div>
      <CardDetails
        headingAs={headingAs}
        name={design.name}
        price={design.price}
        description={design.description}
        info={`${design.caseLabel}, ${design.pins.length} ${design.pins.length === 1 ? 'charm' : 'charms'}`}
        stock={stock}
        addLabel="Add to Cart"
        onAdd={() => addToCart(toCartItem(design, selected))}
      >
        <ColourPicker design={design} colours={colours} selected={selected} onPick={pick} />
      </CardDetails>
    </li>
  );
};

/** Two cases sold together: one price, one button, a colour choice for each. */
const SetCard = ({ set, designs, headingAs }) => {
  const { cart, addToCart } = useCart();
  const [first, second] = designs;
  const one = useColour(first, cart);
  const two = useColour(second, cart);
  const parts = [
    { design: first, colour: one.selected },
    { design: second, colour: two.selected },
  ];
  const stock = getReadySetStock(set, parts, cart);

  return (
    <li className="card-happy col-span-2 flex flex-col overflow-hidden">
      <div className="relative grid grid-cols-2 bg-white">
        {parts.map(({ design, colour }) => (
          <div key={design.slug} className="aspect-[3/4] p-3 sm:p-5">
            <DesignPicture design={design} colour={colour} soldOut={stock === 'soldOut'} />
          </div>
        ))}
        {stock === 'soldOut' && <SoldOutBadge />}
      </div>
      <CardDetails
        headingAs={headingAs}
        name={set.name}
        price={first.price + second.price}
        description={set.description}
        info={`2 ${first.caseLabel}s, ${first.pins.length} charms on each`}
        stock={stock}
        addLabel="Add both to Cart"
        onAdd={() => toSetCartItems(set, parts).forEach(addToCart)}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <ColourPicker design={first} colours={one.colours} selected={one.selected} onPick={one.pick} label="Left case" />
          <ColourPicker design={second} colours={two.colours} selected={two.selected} onPick={two.pick} label="Right case" />
        </div>
      </CardDetails>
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
      {designs.map((design) => {
        if (!design.set) return <DesignCard key={design.slug} design={design} headingAs={headingAs} />;
        const members = readyDesigns.filter((d) => d.set === design.set);
        // The whole set is one card, shown where its first case comes in the list
        return members[0] === design ? (
          <SetCard key={design.set} set={readyDesignSets[design.set]} designs={members} headingAs={headingAs} />
        ) : null;
      })}
    </ul>
  );
};

export default ReadyDesigns;
