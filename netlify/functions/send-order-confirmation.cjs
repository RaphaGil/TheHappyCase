/**
 * Netlify Function: send-order-confirmation
 * Sends (or simulates sending) an order confirmation email via Resend.
 *
 * Frontend calls: POST /api/send-order-confirmation
 * Redirected in netlify.toml to: /.netlify/functions/send-order-confirmation
 *
 * Env:
 * - RESEND_API_KEY (optional but recommended)
 * - FROM_EMAIL (optional, defaults to orders@<your-domain>)
 * - RESEND_DOMAIN or CUSTOM_DOMAIN (optional, if site URL differs from verified Resend domain)
 * - ORDER_NOTIFICATION_EMAIL (optional, where the shop's copy of each order goes; defaults to the reply-to address)
 */

const { Resend } = require("resend");
const { createClient } = require("@supabase/supabase-js");
const { UNSUPPORTED_COUNTRY_ERROR, isSupportedCountry, isUS, isExpress, getDeliveryName, getShippingCost, getDeliveryEstimate } = require("./utils/shipping.cjs");
const { getResendFromEmail, getResendReplyToEmail } = require("./utils/getFromEmail.cjs");
const { buildOrderItemsEmailHtml, formatGBP, escapeHtml } = require("./utils/buildOrderItemsEmailHtml.cjs");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers: corsHeaders, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { success: false, error: "Method not allowed" });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return jsonResponse(400, { success: false, error: "Invalid JSON body" });
  }

  const { paymentIntent, customerInfo, items, shippingCost, subtotal, totalWithShipping } = body;

  if (!customerInfo || !customerInfo.email) {
    return jsonResponse(400, { success: false, error: "Customer email is required" });
  }

  const email = customerInfo.email;

  // Basic email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return jsonResponse(400, { success: false, error: `Invalid email format: ${email}` });
  }

  const country = customerInfo?.address?.country;
  if (!isSupportedCountry(country)) {
    return jsonResponse(400, {
      success: false,
      error: UNSUPPORTED_COUNTRY_ERROR,
    });
  }

  const computedSubtotal =
    typeof subtotal === "number"
      ? subtotal
      : (items || []).reduce(
          (sum, item) =>
            sum +
            ((item.totalPrice ?? item.price ?? item.basePrice ?? 0) *
              (item.quantity ?? 1)),
          0
        );

  let computedShipping = typeof shippingCost === "number" ? shippingCost : 0;
  if (!shippingCost && items && items.length > 0) {
    computedShipping = getShippingCost(items, country, customerInfo.deliveryMethod);
  }

  const shippingLabel = isExpress(customerInfo.deliveryMethod) ? getDeliveryName(country, customerInfo.deliveryMethod) : "Shipping";

  const computedTotal =
    typeof totalWithShipping === "number"
      ? totalWithShipping
      : computedSubtotal + computedShipping;

  const customerName =
    [customerInfo.name, customerInfo.surname].filter(Boolean).join(" ") || "Customer";

  // Prefer short, customer-facing order number (e.g. 12FRBPXG), not full pi_...
  let displayOrderNumber =
    paymentIntent?.metadata?.order_number ||
    paymentIntent?.metadata?.order_id ||
    (paymentIntent?.id
      ? String(paymentIntent.id).slice(-8).toUpperCase()
      : "N/A");

  const orderDate =
    typeof paymentIntent?.created === "number"
      ? new Date(paymentIntent.created * 1000)
      : new Date();
  const formattedOrderDate = orderDate.toLocaleString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  const fromEmail = getResendFromEmail();
  const replyToEmail = getResendReplyToEmail();
  const fromHeader = `The Happy Case <${fromEmail}>`;

  // If RESEND_API_KEY is not configured, return a soft warning so frontend logs a warning, not an error
  if (!RESEND_API_KEY) {
    return jsonResponse(200, {
      success: false,
      message: "Resend API key not configured",
      warning: "RESEND_API_KEY is not set in Netlify environment variables",
      email: {
        to: email,
        from: fromHeader,
        orderNumber: displayOrderNumber,
        subtotal: computedSubtotal,
        shipping: computedShipping,
        total: computedTotal,
      },
    });
  }

  const resend = new Resend(RESEND_API_KEY);

  const subject =
    displayOrderNumber && displayOrderNumber !== "N/A"
      ? `Thank you for your order ${displayOrderNumber} – The Happy Case`
      : "Your order – The Happy Case";

  const websiteUrl = process.env.URL || process.env.FRONTEND_URL || "https://thehappycase.shop";
  const logoUrl = `${websiteUrl}/assets/logo.webp`;
  const viewOrderUrl = `${websiteUrl}/my-orders`;

  // Prefer saved order items (Supabase Storage design images) when available
  let itemsToDisplay = Array.isArray(items) ? items : [];
  const paymentIntentId = paymentIntent?.id || null;
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supabaseUrl && supabaseKey && paymentIntentId) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data: savedOrder } = await supabase
        .from("orders")
        .select("items, order_number")
        .eq("payment_intent_id", paymentIntentId)
        .maybeSingle();
      if (savedOrder?.items && Array.isArray(savedOrder.items) && savedOrder.items.length > 0) {
        itemsToDisplay = savedOrder.items;
        if (savedOrder.order_number) {
          displayOrderNumber = savedOrder.order_number;
        }
      }
    }
  } catch (_) {
    // Keep request items if lookup fails
  }

  const itemsHtml = buildOrderItemsEmailHtml(itemsToDisplay, websiteUrl);

  const address = customerInfo?.address || {};
  const shippingAddressLines = [
    customerName,
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.postal_code || address.postcode,
    address.country,
  ].filter(Boolean);
  const shippingAddressHtml = shippingAddressLines.length
    ? shippingAddressLines.map((l) => `${String(l)}`).join("<br/>")
    : "N/A";

  const emailHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Order confirmation</title>
  </head>
  <body style="margin:0;padding:0;background:#eff6ff;">
    <div style="max-width:640px;margin:0 auto;padding:28px 16px;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f172a;">
      <div style="background:#ffffff;border:1px solid #bfdbfe;border-radius:14px;overflow:hidden;">
        <div style="padding:22px 22px 16px;background:#ffffff;border-bottom:1px solid #bfdbfe;">
          <div style="text-align:center;">
            <img src="${logoUrl}" alt="The Happy Case" style="max-width:140px;height:auto;" />
          </div>
          <h1 style="margin:16px 0 6px;text-align:center;font-size:22px;letter-spacing:0.3px;color:#1d4ed8;">
            Thanks for your purchase
          </h1>
          <p style="margin:0;text-align:center;color:#334155;font-size:14px;">
            We’ve received your order and will start processing it shortly.
          </p>
        </div>

        <div style="padding:22px;">
          <p style="margin:0 0 14px;font-size:15px;color:#0f172a;">Hi <strong>${customerName}</strong>,</p>

          <div style="display:block;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:16px;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <tr>
                <td style="padding:6px 0;color:#475569;">Order ID</td>
                <td style="padding:6px 0;text-align:right;font-weight:700;color:#0f172a;">${displayOrderNumber}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;color:#475569;">Order date</td>
                <td style="padding:6px 0;text-align:right;color:#0f172a;">${formattedOrderDate}</td>
              </tr>
            </table>
          </div>

          <div style="text-align:center;margin:18px 0 0;">
            <a href="${viewOrderUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 18px;border-radius:10px;">
              View order
            </a>
            <div style="margin-top:8px;color:#64748b;font-size:12px;">
              You may need to sign in to view your order.
            </div>
          </div>

          <h2 style="margin:22px 0 10px;font-size:16px;color:#1e40af;">Items purchased</h2>
          <div style="border:1px solid #bfdbfe;border-radius:12px;overflow:hidden;background:#ffffff;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <thead>
                <tr style="background:#dbeafe;">
                  <th style="padding:12px 14px;text-align:left;color:#1e40af;font-weight:700;">Item</th>
                  <th style="padding:12px 14px;text-align:right;color:#1e40af;font-weight:700;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
              <tfoot>
                <tr>
                  <td style="padding:12px 14px;text-align:right;color:#475569;">Subtotal</td>
                  <td style="padding:12px 14px;text-align:right;font-weight:700;color:#0f172a;">${formatGBP(computedSubtotal)}</td>
                </tr>
                <tr>
                  <td style="padding:0 14px 12px;text-align:right;color:#475569;">${shippingLabel}</td>
                  <td style="padding:0 14px 12px;text-align:right;font-weight:700;color:#0f172a;">${formatGBP(computedShipping)}</td>
                </tr>
                <tr>
                  <td style="padding:12px 14px;text-align:right;color:#1e40af;font-weight:800;border-top:1px solid #dbeafe;">Total</td>
                  <td style="padding:12px 14px;text-align:right;color:#1e40af;font-weight:800;border-top:1px solid #dbeafe;">${formatGBP(computedTotal)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <h2 style="margin:22px 0 10px;font-size:16px;color:#1e40af;">Shipping address</h2>
          <div style="border:1px solid #bfdbfe;border-radius:12px;background:#eff6ff;padding:16px;color:#0f172a;font-size:14px;line-height:1.5;">
            ${shippingAddressHtml}
          </div>

          <h2 style="margin:22px 0 10px;font-size:16px;color:#1e40af;">What’s next?</h2>
          <div style="border:1px solid #bfdbfe;border-radius:12px;background:#ffffff;padding:16px;color:#0f172a;font-size:14px;line-height:1.6;">
            <p style="margin:0 0 10px;">Your order will be processed within 2-3 business days. You will receive a shipping confirmation email with tracking details once your items are dispatched.</p>
            <p style="margin:0;"><strong>Estimated delivery:</strong> ${getDeliveryEstimate(country, customerInfo.deliveryMethod)}</p>${isUS(country) ? `
            <p style="margin:10px 0 0;">All customs duties, taxes and fees are included. You won’t need to pay anything extra.</p>` : ""}
          </div>

          <p style="margin:22px 0 0;color:#475569;font-size:12px;text-align:center;">
            If you have any questions, just reply to this email.
          </p>
        </div>
      </div>
    </div>
  </body>
</html>`;

  const lines = [
    `Hi ${customerName},`,
    "",
    "Thank you for your order from The Happy Case.",
    "",
    displayOrderNumber && displayOrderNumber !== "N/A"
      ? `Order number: ${displayOrderNumber}`
      : null,
    "",
    "Items:",
    ...itemsToDisplay.map((item) => {
      const name = item.caseName || item.name || "Custom Case";
      const qty = item.quantity ?? 1;
      const pins = item.pinsDetails || item.pins || [];
      const pinList = Array.isArray(pins)
        ? pins
            .map((p) => (typeof p === "object" ? p.name || "Charm" : String(p)))
            .filter(Boolean)
        : [];
      const uniquePins = [...new Set(pinList)];
      const customText = String(item.customText || item.custom_text || "").trim();
      const caseType = item.caseType || item.case_type;
      const color = item.color || item.caseColor || item.colour || item.case_colour;
      return [
        `- ${name} (x${qty})`,
        caseType ? `  Case: ${caseType}` : null,
        color ? `  Colour: ${color}` : null,
        customText ? `  Name on case: "${customText}"` : null,
        uniquePins.length ? `  Charms: ${uniquePins.join(", ")}` : null,
      ]
        .filter(Boolean)
        .join("\n");
    }),
    "",
    `Subtotal: £${computedSubtotal.toFixed(2)}`,
    `${shippingLabel}: £${computedShipping.toFixed(2)}`,
    `Total:    £${computedTotal.toFixed(2)}`,
    isUS(country) ? "All customs duties, taxes and fees are included. You won't need to pay anything extra." : null,
    "",
    `View your order: ${viewOrderUrl}`,
    "",
    "We will email you again when your order has been dispatched.",
    "",
    "Best wishes,",
    "The Happy Case",
  ].filter(Boolean);

  try {
    const { data, error } = await resend.emails.send({
      from: fromHeader,
      reply_to: replyToEmail,
      to: email,
      subject,
      text: lines.join("\n"),
      html: emailHtml,
    });

    if (error) {
      return jsonResponse(500, {
        success: false,
        error: error.message || "Failed to send email via Resend",
      });
    }

    // Send a copy to the shop owner so every order's details land in the shop inbox
    const ownerEmail = (process.env.ORDER_NOTIFICATION_EMAIL || replyToEmail || "").trim();
    if (ownerEmail && ownerEmail.toLowerCase() !== email.toLowerCase()) {
      const contactLines = [
        `Customer: ${customerName}`,
        `Email: ${email}`,
        customerInfo.phone ? `Phone: ${customerInfo.phone}` : null,
        paymentIntentId ? `Stripe payment: ${paymentIntentId}` : null,
      ].filter(Boolean);
      const ownerBanner = `<div style="max-width:640px;margin:0 auto;padding:16px 16px 0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
        <div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:12px;padding:14px 16px;color:#78350f;font-size:14px;line-height:1.6;">
          <strong>New order received — copy of the customer's confirmation</strong><br/>
          ${contactLines.map((l) => escapeHtml(l)).join("<br/>")}
        </div>
      </div>`;
      try {
        const { error: ownerError } = await resend.emails.send({
          from: fromHeader,
          reply_to: email,
          to: ownerEmail,
          subject: `New order ${displayOrderNumber} – ${customerName} – ${formatGBP(computedTotal)}`,
          text: ["NEW ORDER (copy of customer confirmation)", ...contactLines, "", ...lines].join("\n"),
          html: emailHtml.replace('<body style="margin:0;padding:0;background:#eff6ff;">', (m) => m + ownerBanner),
        });
        if (ownerError) console.error("Failed to send owner order copy:", ownerError);
      } catch (ownerErr) {
        console.error("Failed to send owner order copy:", ownerErr);
      }
    }

    return jsonResponse(200, {
      success: true,
      message: "Order confirmation email sent successfully",
      emailId: data?.id,
      recipient: email,
    });
  } catch (err) {
    return jsonResponse(500, {
      success: false,
      error: err.message || "Failed to send email",
    });
  }
};

