const Stripe = require("stripe");
const { UNSUPPORTED_COUNTRY_ERROR, CASE_REQUIRED_ERROR, isSupportedCountry, hasCase, getDeliveryName } = require("./utils/shipping.cjs");

const toTitleCase = (value) =>
  String(value || "")
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\b\w/g, (m) => m.toUpperCase());

// Human-readable summary of one cart item: case, style, colour, name on case, charms.
const describeItem = (item) => {
  if (!item || typeof item !== "object") return "Item";
  const qty = item.quantity || 1;
  const parts = [`${qty}x ${item.caseName || item.name || item.title || "Item"}`];

  const caseType = item.caseType || item.case_type;
  if (caseType) parts.push(`Case: ${toTitleCase(caseType)}`);

  const color = item.color || item.caseColor || item.colour || item.case_colour;
  if (color) parts.push(`Colour: ${toTitleCase(color)}`);

  const customText = String(item.customText || item.custom_text || "").trim();
  if (customText) parts.push(`Name: "${customText}"`);

  const pins = Array.isArray(item.pinsDetails)
    ? item.pinsDetails
    : Array.isArray(item.pins)
      ? item.pins
      : item.pin
        ? [item.pin]
        : [];
  if (pins.length > 0) {
    const counts = new Map();
    for (const pin of pins) {
      const pinName = (pin && typeof pin === "object" ? pin.name : pin) || "Charm";
      counts.set(pinName, (counts.get(pinName) || 0) + 1);
    }
    const charmList = Array.from(counts.entries())
      .map(([n, c]) => (c > 1 ? `${n} x${c}` : n))
      .join(", ");
    parts.push(`Charms: ${charmList}`);
  }

  return parts.join(" | ");
};

// Helper function to get Stripe instance with validation
const getStripeInstance = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  
  // Validate key exists
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY environment variable is not set. Please configure it in Netlify environment variables.");
  }
  
  // Validate key format (should start with sk_test_ or sk_live_)
  if (!secretKey.startsWith("sk_test_") && !secretKey.startsWith("sk_live_")) {
    throw new Error("Invalid STRIPE_SECRET_KEY format. Key must start with 'sk_test_' (test mode) or 'sk_live_' (live mode).");
  }
  
  // Remove any whitespace that might have been accidentally added
  const cleanKey = secretKey.trim();
  
  try {
    return new Stripe(cleanKey);
  } catch (error) {
    throw new Error(`Failed to initialize Stripe: ${error.message}`);
  }
};

exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
      body: "",
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    // Initialize Stripe with validation
    const stripe = getStripeInstance();
    const { amount, currency, items, customerInfo, clientSecret, deliveryMethod, deliveryCountry } = JSON.parse(event.body || "{}");

    // Validate required fields
    if (!amount || amount <= 0) {
      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ error: "Amount is required and must be greater than 0" }),
      };
    }

    if (!hasCase(items)) {
      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ error: CASE_REQUIRED_ERROR }),
      };
    }

    // All prices are in GBP
    const resolvedCurrency = "gbp";
    const roundedAmount = Math.round(amount);

    // Stripe minimum amounts by currency (in smallest currency unit)
    const minimumAmounts = {
      'gbp': 30,      // 30 pence = £0.30
      'eur': 50,      // 50 cents = €0.50
    };

    const minimumAmount = minimumAmounts[resolvedCurrency] || 30;

    if (roundedAmount < minimumAmount) {
      const currencySymbols = {
        'gbp': '£',
        'eur': '€',
      };
      const symbol = currencySymbols[resolvedCurrency] || resolvedCurrency.toUpperCase();
      const minDisplay = (minimumAmount / 100).toFixed(2);
      const currentDisplay = (roundedAmount / 100).toFixed(2);

      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          error: `Amount is too small. Minimum amount is ${symbol}${minDisplay}. Your amount is ${symbol}${currentDisplay}.`,
        }),
      };
    }

    // Build payment intent parameters
    const paymentIntentParams = {
      amount: roundedAmount,
      currency: resolvedCurrency,
      automatic_payment_methods: { enabled: true },
    };

    // Stripe metadata: max 500 chars per value. Cart items include designImage (base64) which can be huge.
    // Sanitize to strip images and keep only essential fields for Stripe dashboard.
    const STRIPE_META_MAX = 500;
    const sanitizeForMetadata = (obj, maxLen = STRIPE_META_MAX) => {
      const str = typeof obj === "string" ? obj : JSON.stringify(obj);
      return str.length > maxLen ? str.substring(0, maxLen - 3) + "…" : str;
    };
    const sanitizeItems = (arr) => {
      if (!arr || !Array.isArray(arr)) return [];
      return arr.map((item) => ({
        name: item.name || item.caseName || "Item",
        type: item.type,
        quantity: item.quantity || 1,
        price: item.price ?? item.totalPrice ?? 0,
      }));
    };

    // Add metadata if items or customerInfo are provided
    if (items || customerInfo) {
      paymentIntentParams.metadata = {};
      if (items) {
        const slimItems = sanitizeItems(items);
        paymentIntentParams.metadata.items = sanitizeForMetadata(slimItems);
        // One readable line per item (Stripe allows 50 keys, 500 chars each)
        if (Array.isArray(items)) {
          items.slice(0, 40).forEach((item, idx) => {
            paymentIntentParams.metadata[`item_${idx + 1}`] = sanitizeForMetadata(describeItem(item));
          });
        }
      }
      if (customerInfo) {
        paymentIntentParams.metadata.customerInfo = sanitizeForMetadata(customerInfo);
        if (customerInfo.email) {
          paymentIntentParams.receipt_email = customerInfo.email;
        }
      }
      paymentIntentParams.metadata.orderId = `order_${Date.now()}`;
    }

    // Add description
    if (items && Array.isArray(items) && items.length > 0) {
      // Full order details in the description so they appear in Stripe's payment emails and dashboard
      const details = items.map(describeItem).join("\n");
      const description = `Order for ${items.length} item(s):\n${details}`;
      paymentIntentParams.description =
        description.length > 1000 ? description.substring(0, 997) + "…" : description;
    }

    // Shown in Stripe, and used by stripe-webhook when it has to save the order itself
    if (deliveryMethod === "express" || deliveryMethod === "standard") {
      paymentIntentParams.metadata = { ...paymentIntentParams.metadata, delivery_method: deliveryMethod };
      if (deliveryMethod === "express") {
        paymentIntentParams.description = `${getDeliveryName(deliveryCountry, deliveryMethod).toUpperCase()}\n${paymentIntentParams.description || ""}`.slice(0, 1000);
      }
    }

    if (customerInfo?.address) {
      if (!isSupportedCountry(customerInfo.address.country)) {
        return {
          statusCode: 400,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            error: UNSUPPORTED_COUNTRY_ERROR,
          }),
        };
      }
      paymentIntentParams.shipping = {
        name: [customerInfo.name, customerInfo.surname].filter(Boolean).join(" ").trim() || "Customer",
        address: {
          line1: customerInfo.address.line1 || "",
          line2: customerInfo.address.line2 || "",
          city: customerInfo.address.city || "",
          postal_code: customerInfo.address.postal_code || "",
          country: customerInfo.address.country || "GB",
          state: customerInfo.address.state || "",
        },
      };
    }

    let paymentIntent;
    if (clientSecret) {
      // The basket or delivery country changed during checkout: update the same payment.
      // The secret is only known to the customer paying, so it proves the payment is theirs.
      const existing = await stripe.paymentIntents.retrieve(String(clientSecret).split("_secret_")[0]);
      if (existing.client_secret !== clientSecret) throw new Error("Payment not found");

      const { amount: newAmount, metadata = {}, description } = paymentIntentParams;
      delete metadata.orderId; // keep the original one
      for (const key of Object.keys(existing.metadata || {})) {
        if (/^item_\d+$/.test(key) && !(key in metadata)) metadata[key] = ""; // removed from the basket
      }
      paymentIntent = await stripe.paymentIntents.update(existing.id, { amount: newAmount, metadata, description });
    } else {
      paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);
    }

    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        clientSecret: paymentIntent.client_secret,
      }),
    };
  } catch (err) {
    console.error("Error creating payment intent:", err);
    
    // Provide more helpful error messages
    let errorMessage = err.message;
    
    // Check for common Stripe API key errors
    if (err.message && err.message.includes("publishable API key")) {
      errorMessage = "Wrong Stripe key: STRIPE_SECRET_KEY must be your secret key (sk_test_... or sk_live_...), NOT the publishable key (pk_...). Get the correct key from https://dashboard.stripe.com/apikeys";
    } else if (err.message && err.message.includes("Invalid API Key")) {
      errorMessage = "Invalid Stripe API key. Please check your STRIPE_SECRET_KEY in Netlify environment variables. Make sure it starts with 'sk_test_' (test mode) or 'sk_live_' (live mode) and has no extra spaces or characters.";
    } else if (err.message && err.message.includes("No API key provided")) {
      errorMessage = "Stripe API key is missing. Please set STRIPE_SECRET_KEY in Netlify environment variables.";
    } else if (err.message && err.message.includes("STRIPE_SECRET_KEY")) {
      // Keep the validation error message as-is
      errorMessage = err.message;
    }
    
    return {
      statusCode: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ error: errorMessage }),
    };
  }
};
