const states = {
  canceled: ["Canceled", "This order is no longer being processed. Contact support if you need help with the cancellation.", "red"],
  cancelled: ["Canceled", "This order is no longer being processed. Contact support if you need help with the cancellation.", "red"],
  completed: ["Completed", "The provider has marked this order as completed.", "green"],
  complete: ["Completed", "The provider has marked this order as completed.", "green"],
  pending: ["Pending", "Your order is waiting to be processed.", "amber"],
  processing: ["Processing", "Your order is currently being processed.", "blue"],
  inprogress: ["In progress", "Your order is currently in progress.", "blue"],
  queued: ["Queued", "Your order is in the queue and will be processed when ready.", "amber"],
  partial: ["Partially completed", "The provider marked this order as partially completed. Contact support for help with the remaining quantity.", "amber"],
  refunded: ["Refunded", "The order is marked as refunded.", "green"]
};

export function presentOrder(raw) {
  if (!raw || typeof raw !== "object" || !/^[0-9]{1,18}$/.test(String(raw.order_id ?? ""))) return null;
  const id = String(raw.order_id);
  const service = String(raw.service_name || "Social media service")
    .replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim().slice(0, 110) || "Social media service";
  const original = String(raw.status || "Unknown").trim().slice(0, 40);
  const key = original.toLowerCase().replace(/[\s_-]/g, "");
  const [status, explanation, tone] = states[key] || [original, "The latest order status is " + original + ".", "neutral"];
  const number = value => {
    if (value == null || value === "" || !/^\d+(?:\.\d+)?$/.test(String(value))) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : null;
  };
  const currency = typeof raw.currency === "string" && /^[A-Z]{3}$/i.test(raw.currency.trim()) ? raw.currency.trim().toUpperCase() : null;
  const charge = number(raw.charge);
  const formattedCharge = charge === null ? null : Number(String(raw.charge)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const serviceId = /^\d{1,18}$/.test(String(raw.service_id ?? "")) ? String(raw.service_id) : null;
  return { id, serviceId, service, status, explanation, tone,
    quantity: number(raw.quantity), remains: number(raw.remains),
    charge: formattedCharge && currency ? currency + " " + formattedCharge : null };
}

export function orderToolResults(name, output) {
  if (!["get_order_status", "get_recent_orders"].includes(name) || !output || typeof output !== "object") return [];
  const rows = Array.isArray(output.orders) ? output.orders : output.order ? [output.order] : [];
  return rows.map(presentOrder).filter(Boolean).slice(0, 20);
}

export function orderSummary(orders, single = false) {
  if (!orders.length) return "I couldn’t find any matching orders in your account.";
  if (single) return "Order #" + orders[0].id + " is " + orders[0].status.toLowerCase() + ". " + orders[0].explanation;
  return "Here " + (orders.length === 1 ? "is your most recent order." : "are your " + orders.length + " most recent orders.");
}
