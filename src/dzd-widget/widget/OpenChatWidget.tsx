import * as React from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
} from "ai";
import { ChatToggleButton } from "./components/ChatToggleButton";
import { WidgetPanel } from "./components/WidgetPanel";
import { MessageList } from "./components/MessageList";
import { Composer } from "./components/Composer";
import { MarkdownMessage } from "./components/MarkdownMessage";
import { EmptyState } from "./components/EmptyState";
import type { Contact } from "./components/PreChatForm";
const PreChatForm = React.lazy(() => import("./components/PreChatForm").then(m => ({ default: m.PreChatForm })));
import { buildOpenChatWidgetThemeCss } from "./theme";
import { SupportVerification } from "./components/SupportVerification";
import { loadMessages, storeMessages, supportRequest, tabKey, readTicketEdits, conversationId, resetConversationId } from "./support-session";
import dzdMark from "../assets/dzd-mark.png";
import "./brand.css";

const MOBILE_BREAKPOINT_PX = 768;
const DEFAULT_TITLE = "DzD Marketing";
const DEFAULT_PLACEHOLDER = "Type a message...";

export type OpenChatWidgetProps = {
  url: string;
  disableReasoning?: boolean;
  supportMode?: boolean;
};

export function OpenChatWidget({
  url,
  disableReasoning = false,
  supportMode = false,
}: OpenChatWidgetProps) {
  const [verified, setVerified] = React.useState(false);
  const [contactReady, setContactReady] = React.useState(!supportMode);
  const [contactStatus, setContactStatus] = React.useState<"loading" | "ready" | "error">(supportMode ? "loading" : "ready");
  const [contact, setContact] = React.useState<Contact | null>(null);
  const [contactName, setContactName] = React.useState("");
  const [editingContact, setEditingContact] = React.useState(false);
  const showContactForm = supportMode ? !contactReady || editingContact : !contact || editingContact;
  const [input, setInput] = React.useState("");
  const [attachments, setAttachments] = React.useState<File[]>([]);
  const [isOpen, setIsOpen] = React.useState(false);
  const [isInputFocused, setIsInputFocused] = React.useState(false);
  const [isMobileViewport, setIsMobileViewport] = React.useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.innerWidth <= MOBILE_BREAKPOINT_PX;
  });
  const [visualViewportHeight, setVisualViewportHeight] = React.useState(() => {
    if (typeof window === "undefined") {
      return 0;
    }
    return window.visualViewport?.height ?? window.innerHeight;
  });
  const [visualViewportOffsetTop, setVisualViewportOffsetTop] = React.useState(
    () => {
      if (typeof window === "undefined") {
        return 0;
      }
      return window.visualViewport?.offsetTop ?? 0;
    },
  );
  const messageListRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const panelRef = React.useRef<HTMLElement | null>(null);
  const toggleRef = React.useRef<HTMLButtonElement | null>(null);

  const transport = React.useMemo(
    () =>
      new DefaultChatTransport({
        api: url, ...(supportMode ? { headers: { "X-DzD-Tab": tabKey() }, body: () => ({ ticketEdits: readTicketEdits(), conversationId: conversationId() }) } : {}),
      }),
    [url, supportMode],
  );
  const [initialMessages] = React.useState<UIMessage[]>(() => supportMode ? loadMessages() : []);
  const themeCss = React.useMemo(() => buildOpenChatWidgetThemeCss(), []);

  const {
    messages,
    setMessages,
    sendMessage,
    status,
    error,
    stop,
    clearError,
    addToolApprovalResponse,
    regenerate,
  } = useChat<UIMessage>({
    transport, messages: initialMessages,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  const isGenerating = status === "submitted" || status === "streaming";
  const wasGenerating = React.useRef(false);
  React.useEffect(() => {
    if (!supportMode) return;
    if (isGenerating) { wasGenerating.current = true; return; }
    if (wasGenerating.current && status === "ready") {
      wasGenerating.current = false;
      supportRequest("status").then(data => setVerified(data.verified === true)).catch(() => {});
    }
  }, [supportMode, isGenerating, status]);
  const refreshSupport = React.useCallback(() => {
    setContactStatus("loading");
    supportRequest("status").then(data => {
      setContactReady(data.contactSaved === true); setContactName(typeof data.contactName === "string" ? data.contactName : "");
      setVerified(data.verified === true); setContactStatus("ready");
    }).catch(() => setContactStatus("error"));
  }, []);
  React.useEffect(() => { if (supportMode && isOpen) refreshSupport(); }, [supportMode, isOpen, refreshSupport]);
  React.useEffect(() => {
    if (supportMode && status === "ready") storeMessages(messages);
  }, [supportMode, status, messages]);
  const lastMessage = messages[messages.length - 1];
  const needsVerification = !verified && lastMessage?.role === "assistant" && lastMessage.parts.some((p: any) =>
    p.type?.startsWith("tool-") && p.state === "output-available" && p.output?.verification_required === true);

  const canSend =
    (input.trim().length > 0 || attachments.length > 0) && !isGenerating;

  React.useEffect(() => {
    const handleResize = () => {
      setIsMobileViewport(window.innerWidth <= MOBILE_BREAKPOINT_PX);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  React.useEffect(() => {
    const handleViewportChange = () => {
      if (typeof window === "undefined") {
        return;
      }
      setVisualViewportHeight(
        window.visualViewport?.height ?? window.innerHeight,
      );
      setVisualViewportOffsetTop(window.visualViewport?.offsetTop ?? 0);
    };

    handleViewportChange();
    window.addEventListener("resize", handleViewportChange);
    window.visualViewport?.addEventListener("resize", handleViewportChange);
    window.visualViewport?.addEventListener("scroll", handleViewportChange);

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.visualViewport?.removeEventListener(
        "resize",
        handleViewportChange,
      );
      window.visualViewport?.removeEventListener(
        "scroll",
        handleViewportChange,
      );
    };
  }, []);

  React.useEffect(() => {
    if (!isMobileViewport || !isOpen || typeof document === "undefined") {
      return;
    }

    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousOverscroll = body.style.overscrollBehavior;
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";

    return () => {
      body.style.overflow = previousOverflow;
      body.style.overscrollBehavior = previousOverscroll;
    };
  }, [isMobileViewport, isOpen]);

  React.useEffect(() => {
    const scrollToBottom = () => {
      const container = messageListRef.current;
      if (!container) {
        return;
      }
      container.scrollTo({
        top: container.scrollHeight,
        behavior: isGenerating ? "auto" : "smooth",
      });
    };
    scrollToBottom();
  }, [messages, isGenerating]);

  React.useEffect(() => {
    if (!isOpen || typeof document === "undefined") {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }

      const clickedPanel = panelRef.current?.contains(target) ?? false;
      const clickedToggle = toggleRef.current?.contains(target) ?? false;
      if (!clickedPanel && !clickedToggle) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  const toggleOpen = React.useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const closeChat = React.useCallback(() => {
    textareaRef.current?.blur();
    setIsOpen(false);
  }, []);

  const resetChat = React.useCallback(() => {
    if (supportMode) resetConversationId();
    if (isGenerating) {
      stop();
    }
    setMessages([]);
    clearError();
    setInput("");
    setAttachments([]);
    textareaRef.current?.focus();
  }, [clearError, isGenerating, setMessages, stop, supportMode]);

  const submitMessage = React.useCallback(() => {
    const nextInput = input.trim();
    if (showContactForm || (nextInput.length === 0 && attachments.length === 0) || isGenerating) {
      return;
    }

    if (attachments.length > 0) {
      const transfer = new DataTransfer();
      attachments.forEach((file) => {
        transfer.items.add(file);
      });

      if (nextInput.length > 0) {
        void sendMessage({
          text: nextInput,
          files: transfer.files,
        });
      } else {
        void sendMessage({
          files: transfer.files,
        });
      }
    } else {
      void sendMessage({
        text: nextInput,
      });
    }

    setInput("");
    setAttachments([]);
    textareaRef.current?.focus();
  }, [attachments, sendMessage, input, isGenerating, showContactForm, setInput]);

  const handleSubmit = React.useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      submitMessage();
    },
    [submitMessage],
  );

  const handleInputKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key !== "Enter") {
        return;
      }

      if (event.shiftKey || event.nativeEvent.isComposing) {
        return;
      }

      event.preventDefault();
      submitMessage();
    },
    [submitMessage],
  );

  const handleFocusInput = React.useCallback(() => {
    setIsInputFocused(true);
  }, []);

  const handleBlurInput = React.useCallback(() => {
    setIsInputFocused(false);
  }, []);

  const mobilePanelHeight =
    visualViewportHeight > 0
      ? `${Math.round(visualViewportHeight)}px`
      : "100dvh";
  const mobilePanelTop =
    visualViewportOffsetTop > 0
      ? `${Math.round(visualViewportOffsetTop)}px`
      : "0px";

  const panelStyle: React.CSSProperties = isMobileViewport
    ? {
        position: "fixed",
        top: mobilePanelTop,
        left: "0",
        right: "0",
        width: "100vw",
        height: mobilePanelHeight,
        borderRadius: "0",
        background: "#ffffff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        zIndex: 1001,
      }
    : {
        position: "fixed",
        right: "20px",
        bottom: "96px",
        width: "min(480px, calc(100vw - 32px))",
        height: "min(680px, calc(100dvh - 116px))",
        borderRadius: "20px",
        background: "#ffffff",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        zIndex: 1000,
        boxShadow:
          "0 20px 48px rgba(15, 23, 42, 0.16), 0 3px 10px rgba(15, 23, 42, 0.08)",
      };

  const emptyState = (
    <EmptyState
      contactName={contactName}
      isMobileViewport={isMobileViewport}
      onAction={(draft) => {
        setInput(draft);
        textareaRef.current?.focus();
      }}
    />
  );

  return (
    <div data-openchatwidget-root="">
      <style>{themeCss}</style>
      <ChatToggleButton
        ref={toggleRef}
        isOpen={isOpen}
        isMobile={isMobileViewport}
        onToggle={toggleOpen}
        unreadCount={0}
        logoSrc={dzdMark}
      />
      <WidgetPanel
        isOpen={isOpen}
        isMobileViewport={isMobileViewport}
        title={DEFAULT_TITLE}
        onClose={closeChat}
        onResetChat={showContactForm ? undefined : resetChat}
        onEditContact={(supportMode ? contactReady : !!contact) && !showContactForm ? () => setEditingContact(true) : undefined}
        panelStyle={panelStyle}
        panelRef={panelRef}
        logoSrc={dzdMark}
      >
        {supportMode && contactStatus !== "ready" ? (
          <div role="status" style={{ padding: 20, color: "#52627a" }}>
            {contactStatus === "loading" ? "Loading support chat…" : <>Support is temporarily unavailable. <button onClick={refreshSupport}>Retry</button></>}
          </div>
        ) : showContactForm ? (
          <React.Suspense fallback={<div role="status" style={{ padding: 20, color: "#52627a" }}>Loading form…</div>}>
            <PreChatForm initial={contact} onComplete={async next => {
              if (supportMode) await supportRequest("contact", { contact: next });
              setContactName(next.name);
              setContact(next); setContactReady(true); setEditingContact(false);
            }} onCancel={(supportMode ? contactReady : !!contact) ? () => setEditingContact(false) : undefined} />
          </React.Suspense>
        ) : <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minHeight: 0,
          }}
        >
          {supportMode && verified && <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 16px", fontSize: 12, color: "#166534" }}>
            <span>Live account verified</span>
            <button type="button" onClick={async () => {
              if (isGenerating) stop();
              setMessages([]); clearError(); setVerified(false);
              await supportRequest("disconnect", {}).catch(() => {});
            }}>Disconnect</button>
          </div>}
          <MessageList
            messages={messages}
            isGenerating={isGenerating}
            error={error}
            isMobileViewport={isMobileViewport}
            messageContainerRef={messageListRef}
            disableReasoning={supportMode || disableReasoning}
            customerMode={supportMode}
            renderMarkdown={(text) => <MarkdownMessage text={text} />}
            emptyState={emptyState}
            onRespondToToolApproval={(approval) =>
              void addToolApprovalResponse(approval)
            }
          />
          {supportMode && needsVerification && !isGenerating && <SupportVerification onVerified={() => {
            setVerified(true); void regenerate();
          }} />}
          <Composer
            allowAttachments={!supportMode}
            input={input}
            setInput={setInput}
            attachments={attachments}
            onAddAttachments={(nextFiles) => {
              const deduped = new Map<string, File>();
              for (const file of attachments) {
                deduped.set(
                  `${file.name}:${file.size}:${file.lastModified}`,
                  file,
                );
              }
              for (const file of nextFiles) {
                deduped.set(
                  `${file.name}:${file.size}:${file.lastModified}`,
                  file,
                );
              }
              setAttachments(Array.from(deduped.values()));
            }}
            onRemoveAttachment={(fileIndex) => {
              setAttachments((prev) =>
                prev.filter((_, index) => index !== fileIndex),
              );
            }}
            placeholder={DEFAULT_PLACEHOLDER}
            isGenerating={isGenerating}
            canSend={canSend}
            isMobileViewport={isMobileViewport}
            isInputFocused={isInputFocused}
            textareaRef={textareaRef}
            onSubmit={handleSubmit}
            onStop={() => void stop()}
            onInputKeyDown={handleInputKeyDown}
            onFocus={handleFocusInput}
            onBlur={handleBlurInput}
            logoSrc={dzdMark}
          />
        </div>}
      </WidgetPanel>
    </div>
  );
}

export default OpenChatWidget;
