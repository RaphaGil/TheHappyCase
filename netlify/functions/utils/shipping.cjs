// Delivery fees in GBP. Keep in sync with src/utils/shipping.js
const UNSUPPORTED_COUNTRY_ERROR =
  "We currently only ship to the United Kingdom and the United States. Please use a UK or US delivery address.";

const normalizeCountry = (country) => String(country || "").trim().toUpperCase();

/** An empty country is allowed: older checkouts did not send one. */
const isSupportedCountry = (country) => ["", "GB", "UK", "US"].includes(normalizeCountry(country));

const isUS = (country) => normalizeCountry(country) === "US";

const CASE_REQUIRED_ERROR = "Charms are sold together with a passport case. Please add a case to your basket to check out.";

const countCases = (items) =>
  items
    .filter((item) => item.type !== "charm" && !(item.category && item.pin))
    .reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

/** Charms are only sold together with a case, so every order needs at least one. */
const hasCase = (items) => Array.isArray(items) && countCases(items) > 0;

/** The customer's choice arrives as customerInfo.deliveryMethod: "standard" or "express". */
const isExpress = (method) => method === "express";

const getDeliveryName = (country, method) => {
  if (!isExpress(method)) return "Standard delivery";
  return isUS(country) ? "USA express delivery" : "Next business day delivery";
};

const getShippingCost = (items, country, method) => {
  if (!Array.isArray(items) || items.length === 0) return 0;
  if (!isUS(country)) return isExpress(method) ? 7.3 : 3;
  if (isExpress(method)) return 38; // per order, however many cases
  return countCases(items) > 1 ? 25 : 14;
};

const getDeliveryEstimate = (country, method) => {
  if (isUS(country)) return isExpress(method) ? "3-4 business days after dispatch" : "10-15 business days after dispatch";
  return isExpress(method) ? "1 business day after dispatch" : "3-5 business days after dispatch";
};

module.exports = {
  UNSUPPORTED_COUNTRY_ERROR,
  CASE_REQUIRED_ERROR,
  isSupportedCountry,
  isUS,
  isExpress,
  getDeliveryName,
  hasCase,
  getShippingCost,
  getDeliveryEstimate,
};
