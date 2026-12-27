import * as React from "react";
import "./chat-launcher.css";
import launcherIcon from "./dzd-chat-launcher.png";

type OpenChatWidgetToggleProps = {
  isOpen: boolean;
  onToggle: () => void;
  isMobile?: boolean;
  logoSrc?: string;
  unreadCount?: number;
};

function ChatIcon() {
  return <img className="dzd-launcher-art" src={launcherIcon} alt="" aria-hidden="true" />;
}

function CloseIcon() {
  return (
    <svg className="dzd-launcher-close-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export const ChatToggleButton = React.forwardRef<HTMLButtonElement, OpenChatWidgetToggleProps>(
  function ChatToggleButton({ isOpen, onToggle, isMobile = false, unreadCount = 0 }, ref) {
    const size = isMobile ? 56 : 60;
    const hasUnread = !isOpen && unreadCount > 0;
    return (
      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        className={`dzd-chat-launcher${isOpen ? " dzd-chat-launcher-open" : ""}`}
        aria-label={isOpen ? "Close chat" : hasUnread ? `Open chat, ${unreadCount} unread messages` : "Open chat"}
        aria-expanded={isOpen}
        style={{
          position: "fixed",
          right: "20px",
          bottom: isMobile ? "max(91px, calc(64px + env(safe-area-inset-bottom, 0px) + 16px))" : "20px",
          width: size,
          height: size,
          zIndex: 1000,
        }}
      >
        {isOpen ? <CloseIcon /> : <ChatIcon />}
        {hasUnread && (
          <span className="dzd-launcher-unread" aria-hidden="true">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>
    );
  },
);
