/**
 * PRODUCTION Inventory Netlify Function
 *
 * Reads inventory from Supabase table: inventory_items
 * and maps it into the same structure used by your frontend.
 *
 * Required Netlify env vars:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 */

const { createClient } = require("@supabase/supabase-js");
const { buildAllInventoryItems } = require("./utils/buildInventoryItems.cjs");

const toQty = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? null : n;
};

/**
 * Turn the dashboard payload ({ cases, caseColors, pins }, all index-based arrays
 * that follow products.json order) into inventory_items rows.
 */
const buildRowsFromPayload = (Products, payload) => {
  const { cases = [], caseColors = [], pins = {} } = payload || {};
  const qtyById = new Map();

  Products.cases.forEach((caseItem, caseIndex) => {
    (caseItem.colors || []).forEach((color, colorIndex) => {
      const overall = toQty(cases[caseIndex]);
      const perColour = toQty(caseColors[caseIndex]?.[colorIndex]);
      qtyById.set(`case-${caseItem.id}-color-${color.color}`, overall ?? perColour);
    });
  });

  ["flags", "colorful", "bronze"].forEach((category) => {
    (Products.pins[category] || []).forEach((pin, index) => {
      qtyById.set(`pin-${category}-${pin.id}`, toQty(pins[category]?.[index]));
    });
  });

  return buildAllInventoryItems(Products).map((item) => ({
    ...item,
    qty_in_stock: qtyById.has(item.item_id) ? qtyById.get(item.item_id) : null,
  }));
};

// --------------------
// Helper: Send JSON response
// --------------------
const sendResponse = (statusCode, body, headers = {}) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    ...headers,
  },
  body: JSON.stringify(body),
});

// --------------------
// Load products.json
// Use require() to ensure it's bundled with the function
// Try multiple paths for reliability
// --------------------
const loadProductsJson = () => {
  try {
    // Try same directory first (most reliable for Netlify bundling)
    try {
      const Products = require("./products.json");
      console.log("✅ Loaded products.json from same directory");
      console.log("[API INVENTORY] Products structure:", {
        hasCases: !!Products.cases,
        casesLength: Products.cases?.length,
        hasPins: !!Products.pins,
        pinsFlags: Products.pins?.flags?.length,
        pinsColorful: Products.pins?.colorful?.length,
        pinsBronze: Products.pins?.bronze?.length,
      });
      return Products;
    } catch (err) {
      // Fallback to data subdirectory
      const Products = require("./data/products.json");
      console.log("✅ Loaded products.json from data subdirectory");
      console.log("[API INVENTORY] Products structure:", {
        hasCases: !!Products.cases,
        casesLength: Products.cases?.length,
        hasPins: !!Products.pins,
        pinsFlags: Products.pins?.flags?.length,
        pinsColorful: Products.pins?.colorful?.length,
        pinsBronze: Products.pins?.bronze?.length,
      });
      return Products;
    }
  } catch (err) {
    console.error("❌ Failed to load products.json:", err.message);
    return null;
  }
};

// --------------------
// POST: save quantities from the dashboard
// --------------------
const saveInventory = async (event) => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return sendResponse(500, { success: false, error: "Supabase credentials missing" });
  }

  const Products = loadProductsJson();
  if (!Products?.cases || !Products?.pins) {
    return sendResponse(500, { success: false, error: "products.json missing or invalid" });
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return sendResponse(400, { success: false, error: "Invalid JSON body" });
  }

  try {
    const rows = buildRowsFromPayload(Products, payload);
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { error } = await supabase
      .from("inventory_items")
      .upsert(rows, { onConflict: "item_id", ignoreDuplicates: false });
    if (error) throw error;

    return sendResponse(200, { success: true, updated: rows.length });
  } catch (err) {
    console.error("[API INVENTORY] Save failed:", err);
    return sendResponse(500, { success: false, error: err.message || "Failed to save inventory" });
  }
};

// --------------------
// Main handler
// --------------------
exports.handler = async (event) => {
  // CORS preflight
  if (event.httpMethod === "OPTIONS") return sendResponse(200, {});

  if (event.httpMethod === "POST") return saveInventory(event);

  if (event.httpMethod !== "GET") {
    return sendResponse(405, {
      success: false,
      error: "Method not allowed",
      message: "Only GET and POST requests are allowed",
    });
  }

  try {
    // --------------------
    // 1) Check environment variables
    // --------------------
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("❌ Missing Supabase credentials");
      return sendResponse(500, {
        success: false,
        error: "Supabase credentials missing in Netlify environment variables",
      });
    }

    // --------------------
    // 2) Load products.json
    // --------------------
    const Products = loadProductsJson();
    if (!Products) {
      return sendResponse(500, {
        success: false,
        error: "products.json missing",
        message:
          "products.json was not found in the deployed Netlify function bundle. Move it into netlify/functions/data/products.json.",
      });
    }
    if (!Array.isArray(Products.cases) || !Products.pins) {
      return sendResponse(500, {
        success: false,
        error: "products.json has invalid structure",
      });
    }

    // --------------------
    // 3) Init Supabase
    // --------------------
    console.log("[API INVENTORY] Initializing Supabase client...");
    const supabase = createClient(supabaseUrl, supabaseKey);

    // --------------------
    // 4) Fetch inventory from Supabase
    // --------------------
    console.log("[API INVENTORY] Fetching inventory from Supabase...");
    let items = [];
    try {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .order("item_type")
        .order("product_id");

      if (error) {
        console.error("[API INVENTORY] Supabase error:", error);
        // If table doesn't exist, return empty structure
        if (
          error.code === "PGRST116" ||
          error.code === "42P01" ||
          error.message?.includes("does not exist")
        ) {
          console.log("[API INVENTORY] Table missing, returning empty inventory");
          return sendResponse(200, {
            success: true,
            inventory: {
              cases: Products.cases.map(() => null),
              caseColors: Products.cases.map((c) =>
                Array.isArray(c.colors) ? c.colors.map(() => null) : []
              ),
              pins: {
                flags: Array.isArray(Products.pins.flags)
                  ? Products.pins.flags.map(() => null)
                  : [],
                colorful: Array.isArray(Products.pins.colorful)
                  ? Products.pins.colorful.map(() => null)
                  : [],
                bronze: Array.isArray(Products.pins.bronze)
                  ? Products.pins.bronze.map(() => null)
                  : [],
              },
            },
            meta: {
              itemsFetched: 0,
              casesCount: Products.cases.length,
              note: "inventory_items table does not exist",
            },
          });
        }

        throw new Error(error.message);
      }

      items = data || [];
    } catch (queryError) {
      console.error("[API INVENTORY] Supabase query exception:", queryError);
      return sendResponse(500, {
        success: false,
        error: "Supabase query exception",
        details: queryError.message || String(queryError),
      });
    }

    // --------------------
    // 5) Create empty inventory structure
    // --------------------
    const inventory = {
      cases: Products.cases.map(() => null),
      caseColors: Products.cases.map((c) =>
        Array.isArray(c.colors) ? c.colors.map(() => null) : []
      ),
      pins: {
        flags: Array.isArray(Products.pins.flags)
          ? Products.pins.flags.map(() => null)
          : [],
        colorful: Array.isArray(Products.pins.colorful)
          ? Products.pins.colorful.map(() => null)
          : [],
        bronze: Array.isArray(Products.pins.bronze)
          ? Products.pins.bronze.map(() => null)
          : [],
      },
    };

    // --------------------
    // 6) Map Supabase items into structure
    // --------------------
    for (const item of items) {
      const qty = item.qty_in_stock ?? null;

      if (item.item_type === "case_color") {
        const caseIndex = Products.cases.findIndex((c) => c.id === item.product_id);
        if (caseIndex === -1) continue;
        const caseData = Products.cases[caseIndex];
        if (!caseData || !Array.isArray(caseData.colors)) continue;
        const colorIndex = caseData.colors.findIndex((c) => c.color === item.color);
        if (colorIndex === -1) continue;
        inventory.caseColors[caseIndex][colorIndex] = qty;
      }

      if (item.item_type === "pin_flags") {
        const index = Products.pins.flags.findIndex((p) => p.id === item.product_id);
        if (index !== -1) inventory.pins.flags[index] = qty;
      }

      if (item.item_type === "pin_colorful") {
        const index = Products.pins.colorful.findIndex((p) => p.id === item.product_id);
        if (index !== -1) inventory.pins.colorful[index] = qty;
      }

      if (item.item_type === "pin_bronze") {
        const index = Products.pins.bronze.findIndex((p) => p.id === item.product_id);
        if (index !== -1) inventory.pins.bronze[index] = qty;
      }
    }

    inventory.pinQtyById = {
      flags: Object.fromEntries(
        items
          .filter((item) => item.item_type === "pin_flags")
          .map((item) => [item.product_id, item.qty_in_stock ?? null])
      ),
      colorful: Object.fromEntries(
        items
          .filter((item) => item.item_type === "pin_colorful")
          .map((item) => [item.product_id, item.qty_in_stock ?? null])
      ),
      bronze: Object.fromEntries(
        items
          .filter((item) => item.item_type === "pin_bronze")
          .map((item) => [item.product_id, item.qty_in_stock ?? null])
      ),
    };

    inventory.caseQtyByType = {};
    for (const item of items) {
      if (item.item_type !== "case_color" || item.color == null) continue;
      const caseData = Products.cases.find((c) => c.id === item.product_id);
      if (!caseData?.type) continue;
      if (!inventory.caseQtyByType[caseData.type]) {
        inventory.caseQtyByType[caseData.type] = {};
      }
      inventory.caseQtyByType[caseData.type][item.color] = item.qty_in_stock ?? null;
    }

    // --------------------
    // 7) Return response
    // --------------------
    return sendResponse(200, {
      success: true,
      inventory,
      meta: {
        itemsFetched: items.length,
        casesCount: Products.cases.length,
      },
    });
  } catch (err) {
    console.error("❌ INVENTORY FUNCTION CRASH:", err);
    return sendResponse(500, {
      success: false,
      error: err.message || "Unknown server error",
      details: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
  }
};
