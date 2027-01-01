// Delivery fees in GBP. Keep in sync with netlify/functions/utils/shipping.cjs
export const UK_DELIVERY_GBP = 3;
export const UK_EXPRESS_DELIVERY_GBP = 7.3;
export const US_DELIVERY_ONE_CASE_GBP = 14;
export const US_DELIVERY_MORE_CASES_GBP = 25;
export const US_EXPRESS_DELIVERY_GBP = 38; // per order, however many cases

export const DELIVERY_COUNTRIES = [
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
];

export const US_FEES_INCLUDED = 'All customs duties, taxes and fees are included, so there is nothing extra to pay.';

const countCases = (items) =>
  items
    .filter((item) => item.type !== 'charm' && !(item.category && item.pin))
    .reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

export const isExpress = (method) => method === 'express';

/** Charms are only sold together with a case, so every order needs at least one. */
export const hasCase = (items) => countCases(items || []) > 0;

export const CASE_REQUIRED = 'Charms are sold together with a passport case. Please add a case to your basket to check out.';

/** Delivery for a whole order. In the USA the fee depends on how many cases there are; charms don't count. */
export const getShippingCost = (items, country = 'GB', method = 'standard') => {
  if (!items?.length) return 0;
  if (country !== 'US') return isExpress(method) ? UK_EXPRESS_DELIVERY_GBP : UK_DELIVERY_GBP;
  if (isExpress(method)) return US_EXPRESS_DELIVERY_GBP;
  return countCases(items) > 1 ? US_DELIVERY_MORE_CASES_GBP : US_DELIVERY_ONE_CASE_GBP;
};

/** What the customer can choose at checkout. The choice is saved as customerInfo.deliveryMethod. */
export const getDeliveryOptions = (items, country) => {
  const options = {
    GB: [
      { id: 'standard', name: 'Standard delivery', time: 'Arrives in 3–5 business days after dispatch' },
      { id: 'express', name: 'Next business day delivery', time: 'Arrives 1 business day after dispatch' },
    ],
    US: [
      { id: 'standard', name: 'Standard delivery', time: 'Arrives in 10–15 business days after dispatch' },
      { id: 'express', name: 'Express delivery', time: 'Arrives in 3–4 business days after dispatch' },
    ],
  };
  return (options[country] || []).map((option) => ({ ...option, price: getShippingCost(items, country, option.id) }));
};
