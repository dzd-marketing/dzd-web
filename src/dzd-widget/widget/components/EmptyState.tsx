import * as React from "react";
import { ShoppingCart, Package, Wallet, Headset } from "lucide-react";
import { renderRobot } from "../robot.mjs";

type EmptyStateProps = {
  isMobileViewport: boolean;
  contactName?: string;
  onAction: (draft: string) => void;
};

const actions = [
  { label: "New order", icon: ShoppingCart, draft: "I'd like to place a new order." },
  { label: "Track order", icon: Package, draft: "Please track my order #" },
  { label: "Check balance", icon: Wallet, draft: "What is my wallet balance?" },
  { label: "Contact support", icon: Headset, draft: "I need help from support." },
];

const robotSvg = renderRobot(0);

export function EmptyState({ onAction, contactName }: EmptyStateProps) {
  return (
    <section className="dzd-welcome" aria-label="Conversation introduction">
      <div className="dzd-welcome-robot" aria-hidden="true" dangerouslySetInnerHTML={{ __html: robotSvg }} />
      <h2>{contactName ? `Hi, ${contactName}!` : "How can we help you?"}</h2>
      <p>{contactName ? "How can we help you today?" : "Get help with your DzD Marketing orders."}</p>
      <div className="dzd-actions">
        {actions.map(({ label, icon: Icon, draft }) => (
          <button type="button" key={label} onClick={() => onAction(draft)}>
            <span className="dzd-action-icon"><Icon size={19} strokeWidth={1.9} aria-hidden="true" /></span>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
