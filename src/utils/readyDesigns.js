import Products from '../data/products.json';
import designs from '../data/readyDesigns.json';
import { getMaxAvailableQuantity } from './inventory';
import { getCharmInventoryState } from './charmInventory';
import { getCaseDisplayName, getColorName } from './passportcases/helpers';

/** Ready-made designs with their colours, charms and pictures filled in from the product list. */
export const readyDesigns = designs.map((design) => ({
  ...design,
  caseLabel: `${getCaseDisplayName(design.caseType)} case`,
  colors: Products.cases
    .find((c) => c.type === design.caseType)
    .colors.map(({ color, image }) => ({
      color,
      name: getColorName(image),
      caseImage: image,
      // Pictures are drawn by scripts/build-ready-designs.js
      image:
        color === design.color
          ? `/images/ReadyDesigns/${design.slug}.webp`
          : `/images/ReadyDesigns/${design.slug}/${color.slice(1)}.webp`,
    })),
  pins: design.charms.map(({ category, id }) => ({
    ...Products.pins[category].find((p) => p.id === id),
    category,
    // The design has one fixed price, so its charms add nothing on top
    price: 0,
  })),
}));

/** Basket item: the fixed price sits on the case, so totals, checkout and stock all work as for any case. */
export const toCartItem = (design, colour) => ({
  id: `ready-${design.slug}-${colour.color.slice(1)}`,
  name: `${design.name} ready-made design`,
  caseName: `${design.name} ready-made design`,
  readyDesign: design.slug,
  caseType: design.caseType,
  color: colour.color,
  pins: design.pins,
  pinsDetails: design.pins,
  basePrice: design.price,
  casePrice: design.price,
  pinsPrice: 0,
  totalPrice: design.price,
  price: design.price,
  image: colour.image,
  caseImage: colour.caseImage,
  designImage: colour.image,
  quantity: 1,
});

/** 'soldOut' = nothing left in the shop, 'inBasket' = the last ones are already in this basket. */
export const getReadyDesignStock = (design, colour, cart) => {
  const check = (basket) => {
    const caseLeft = getMaxAvailableQuantity({ caseType: design.caseType, color: colour.color }, basket);
    return caseLeft !== 0 && design.pins.every((pin) => !getCharmInventoryState(pin, { cart: basket }).isUnavailable);
  };
  if (!check([])) return 'soldOut';
  return check(cart) ? 'available' : 'inBasket';
};
