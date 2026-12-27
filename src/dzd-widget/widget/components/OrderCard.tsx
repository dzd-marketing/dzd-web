import React from "react";
import { Package } from "lucide-react";

export type OrderView = {
  id: string; serviceId?: string | null; service: string; status: string; explanation: string; tone: string;
  quantity: string | null; remains: string | null; charge: string | null;
};

export function OrderCard({ order }: { order: OrderView }) {
  const details = [
    ["Service ID", order.serviceId], ["Quantity", order.quantity], ["Remaining", order.remains], ["Amount", order.charge]
  ].filter(([, value]) => value);
  return <section className="dzd-order-card" aria-label={"Order " + order.id}>
    <header className="dzd-order-card-header">
      <span className="dzd-order-icon"><Package size={18} aria-hidden="true" /></span>
      <div className="dzd-order-heading"><span>Order details</span><strong>#{order.id}</strong></div>
      <span className={"dzd-order-badge dzd-order-badge-" + order.tone}>{order.status}</span>
    </header>
    <div className="dzd-order-service">{order.service}</div>
    {details.length > 0 && <dl className="dzd-order-fields">
      {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>}
  </section>;
}
