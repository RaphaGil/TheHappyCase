import Products from '../data/products.json';
import designs from '../data/readyDesigns.json';
import { getMaxAvailableQuantity } from './inventory';
import { getCharmInventoryState } from './charmInventory';
import { getCaseDisplayName, getColorName } from './passportcases/helpers';

/** Ready-made designs with their case, charms and picture filled in from the product list. */
export const readyDesigns = designs.map((design) => {
  const caseData = Products.cases.find((c) => c.type === design.caseType);
  const caseImage = caseData.colors.find((c) => c.color === design.color).image;
  return {
    ...design,
    image: `/images/ReadyDesigns/${design.slug}.webp`,
    caseImage,
    caseLabel: `${getCaseDisplayName(design.caseType)} case in ${getColorName(caseImage)}`,
    pins: design.charms.map(({ category, id }) => ({
      ...Products.pins[category].find((p) => p.id === id),
      category,
      // The design has one fixed price, so its charms add nothing on top
      price: 0,
    })),
  };
});

/** Basket item: the fixed price sits on the case, so totals, checkout and stock all work as for any case. */
export const toCartItem = (design) => ({
  id: `ready-${design.slug}`,
  name: `${design.name} ready-made design`,
  caseName: `${design.name} ready-made design`,
  readyDesign: design.slug,
  caseType: design.caseType,
  color: design.color,
  pins: design.pins,
  pinsDetails: design.pins,
  basePrice: design.price,
  casePrice: design.price,
  pinsPrice: 0,
  totalPrice: design.price,
  price: design.price,
  image: design.image,
  caseImage: design.caseImage,
  designImage: design.image,
  quantity: 1,
});

/** 'soldOut' = nothing left in the shop, 'inBasket' = the last ones are already in this basket. */
export const getReadyDesignStock = (design, cart) => {
  const check = (basket) => {
    const caseLeft = getMaxAvailableQuantity({ caseType: design.caseType, color: design.color }, basket);
    return caseLeft !== 0 && design.pins.every((pin) => !getCharmInventoryState(pin, { cart: basket }).isUnavailable);
  };
  if (!check([])) return 'soldOut';
  return check(cart) ? 'available' : 'inBasket';
};
