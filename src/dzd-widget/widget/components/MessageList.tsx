import * as React from "react";
import type { UIMessage } from "ai";
import { ReasoningPanel } from "./ReasoningPanel";
import { Tool } from "./ai-elements/Tool";
import { TicketDraft, TicketReceipt, type TicketDraftData } from "./TicketDraft";
import { OrderCard, type OrderView } from "./OrderCard";
import { LineReveal } from "./LineReveal";
import { orderToolResults } from "../utils/orderPresentation.mjs";
import { isNewTicketRequest, isSeparateTicketRequest, isRepeatedTicketPrompt, readTicketReceipt } from "../utils/ticketFlow.mjs";
import {
  extractRenderableUserFiles,
  extractRenderableUserText,
  hasStreamingAssistantParts,
  isReasoningPart,
  isTextPart,
  isToolPart,
  type WidgetToolPart,
} from "../utils/chat";

type WidgetMessageListProps = {
  messages: ReadonlyArray<UIMessage>;
  isGenerating: boolean;
  error?: Error;
  messageContainerRef: React.RefObject<HTMLDivElement | null>;
  isMobileViewport: boolean;
  disableReasoning?: boolean;
  customerMode?: boolean;
  renderMarkdown: (text: string) => React.ReactNode;
  emptyState?: React.ReactNode;
  onRespondToToolApproval?: (approval: {
    id: string;
    approved: boolean;
    reason?: string;
  }) => void;
};

type RenderableAssistantPart =
  | {
      kind: "reasoning";
      key: string;
      text: string;
      isStreaming: boolean;
    }
  | {
      kind: "text";
      key: string;
      text: string;
    }
  | {
      kind: "tool";
      key: string;
      part: WidgetToolPart;
    }
  | { kind: "orders"; key: string; orders: OrderView[] }
  | { kind: "ticket"; key: string; draft: TicketDraftData; contextual: boolean }
  | { kind: "receipt"; key: string; requestId: string; ticketId: string };

function getRenderableAssistantParts(
  message: UIMessage,
  disableReasoning: boolean,
  customerMode = false,
) {
  const renderableParts: RenderableAssistantPart[] = [];

  message.parts.forEach((part, index) => {
    if (!customerMode && !disableReasoning && isReasoningPart(part)) {
      renderableParts.push({
        kind: "reasoning",
        key: `${message.id}-reasoning-${index}`,
        text: part.text,
        isStreaming: part.state === "streaming",
      });
      return;
    }

    if (isTextPart(part) && part.text.trim()) {
      renderableParts.push({
        kind: "text",
        key: `${message.id}-text-${index}`,
        text: part.text,
      });
      return;
    }

    if (isToolPart(part)) {
      if (customerMode) {
        const name = part.type === "dynamic-tool" ? part.toolName : part.type.slice(5);
        const draft = part.state === "output-available" && part.output && typeof part.output === "object" && "ticket_draft" in part.output
          ? (part.output as { ticket_draft: TicketDraftData }).ticket_draft : null;
        if (name === "prepare_support_ticket" && draft?.requestId) {
          renderableParts.push({ kind: "ticket", key: `${message.id}-ticket-${index}`, draft,
            contextual: (part.output as {contextual?:boolean}).contextual === true });
          return;
        }
        const receipt = part.state === "output-available" && part.output && typeof part.output === "object" && "ticket_receipt" in part.output
          ? (part.output as {ticket_receipt:{requestId:string;ticketId:string}}).ticket_receipt : null;
        if (name === "submit_support_ticket" && receipt?.requestId && receipt?.ticketId) {
          renderableParts.push({kind:"receipt", key:`${message.id}-receipt-${index}`, ...receipt});
          return;
        }
        const orders = part.state === "output-available" ? orderToolResults(name, part.output) : [];
        if (orders.length) renderableParts.push({ kind: "orders", key: `${message.id}-orders-${index}`, orders });
        return;
      }
      renderableParts.push({
        kind: "tool",
        key: `${message.id}-tool-${part.toolCallId}-${index}`,
        part,
      });
    }
  });

  return renderableParts;
}

export function MessageList({
  messages,
  isGenerating,
  error,
  messageContainerRef,
  isMobileViewport,
  disableReasoning = false,
  customerMode = false,
  renderMarkdown,
  emptyState,
  onRespondToToolApproval,
}: WidgetMessageListProps) {
  const [receipts, setReceipts] = React.useState<Record<string, string>>({});
  const initialMessageIds = React.useRef(new Set(messages.map(m => m.id)));
  const chatReceipts: Record<string,string> = {};
  const draftIds = new Set<string>();
  for (const message of messages) for (const part of message.parts) {
    if (!("output" in part) || !part.output || typeof part.output !== "object") continue;
    const out = part.output as {ticket_draft?:TicketDraftData;ticket_receipt?:{requestId:string;ticketId:string}};
    if (out.ticket_draft?.requestId) draftIds.add(out.ticket_draft.requestId);
    if (out.ticket_receipt?.requestId && /^TKT-[0-9a-f-]{36}$/i.test(out.ticket_receipt.ticketId))
      chatReceipts[out.ticket_receipt.requestId] = out.ticket_receipt.ticketId;
  }
  React.useEffect(() => {
    for (const [requestId,ticketId] of Object.entries(chatReceipts)) {
      try { sessionStorage.setItem("dzd_ticket_" + requestId, JSON.stringify({ticketId})); } catch {}
    }
  }, [messages]);
  const receiptFor = (id: string) => chatReceipts[id] || receipts[id] || readTicketReceipt(id, typeof sessionStorage === "undefined" ? null : sessionStorage);
  const visibleMessages = messages.filter((message) => {
    if (message.role === "user") {
      const userText = extractRenderableUserText(message.parts);
      const userFiles = extractRenderableUserFiles(message.parts);
      return userText.trim().length > 0 || userFiles.length > 0;
    }

    if (message.role === "assistant") {
      return getRenderableAssistantParts(message, disableReasoning, customerMode).length > 0;
    }

    return false;
  });

  const hasStreamingAssistantMessage = messages.some(
    (message) =>
      message.role === "assistant" && hasStreamingAssistantParts(message.parts),
  );
  const showPendingIndicator = isGenerating && !hasStreamingAssistantMessage;
  let lastUserIndex = -1;
  for (let i = 0; i < messages.length; i++) if (messages[i].role === "user") lastUserIndex = i;
  const hasCustomerReply = messages.slice(lastUserIndex + 1).some(m =>
    m.role === "assistant" && getRenderableAssistantParts(m, true, true).length > 0);
  const hasActiveTool = messages.slice(lastUserIndex + 1).some(m => m.role === "assistant" &&
    m.parts.some(p => isToolPart(p) && (p.state === "input-streaming" || p.state === "input-available")));
  const customerPending = customerMode && isGenerating && (!hasCustomerReply || hasActiveTool);

  const renderedTicketIds = new Set<string>();
  let completedTicket: { orderId?: string } | null = null;
  let separateFlow = false;
  return (
    <div
      ref={messageContainerRef}
      data-dzd-message-scroll
      style={{
        padding: isMobileViewport ? "10px 14px 12px" : "8px 18px 14px",
        overflowY: "auto",
        WebkitOverflowScrolling: "touch",
        overscrollBehaviorY: "contain",
        display: "flex",
        flexDirection: "column",
        gap: isMobileViewport ? "16px" : "14px",
        flex: 1,
      }}
    >
      {visibleMessages.length === 0 ? (
        <div
          style={{
            padding: isMobileViewport ? "4px 2px 2px" : "2px 2px 4px",
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
          }}
        >
          {emptyState ?? null}
        </div>
      ) : null}

      {visibleMessages.map((message) => {
        if (message.role === "user") {
          const text = extractRenderableUserText(message.parts);
          const files = extractRenderableUserFiles(message.parts);

          if (!text.trim() && files.length === 0) {
            return null;
          }

          return (
            <article
              key={message.id}
              style={{
                alignSelf: "flex-end",
                background: "#0060f0",
                border: "none",
                borderRadius: "20px",
                padding: isMobileViewport ? "11px 14px" : "10px 14px",
                maxWidth: isMobileViewport ? "90%" : "86%",
                color: "#ffffff",
                fontSize: isMobileViewport ? "16px" : "15px",
                lineHeight: 1.5,
                boxShadow: "none",
              }}
            >
              {files.length > 0 ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    marginBottom: text.trim() ? "10px" : 0,
                  }}
                >
                  {files.map((file, index) => {
                    const isImage = file.mediaType.startsWith("image/");
                    const fileLabel =
                      file.filename?.trim() || `Attachment ${index + 1}`;

                    return (
                      <a
                        key={`${message.id}-file-${index}-${file.url}`}
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          borderRadius: "12px",
                          border: "1px solid #e5e7eb",
                          background: "#ffffff",
                          color: "#111827",
                          textDecoration: "none",
                          overflow: "hidden",
                        }}
                      >
                        {isImage ? (
                          <img
                            src={file.url}
                            alt={fileLabel}
                            style={{
                              display: "block",
                              width: "100%",
                              maxHeight: "220px",
                              objectFit: "cover",
                            }}
                          />
                        ) : null}
                        <div
                          style={{
                            padding: "8px 10px",
                            fontSize: "12px",
                            color: "#374151",
                            borderTop: isImage ? "1px solid #e5e7eb" : "none",
                          }}
                        >
                          {fileLabel}
                        </div>
                      </a>
                    );
                  })}
                </div>
              ) : null}

              <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{text}</p>
            </article>
          );
        }

        const previousUser = messages.slice(0, messages.indexOf(message)).reverse().find(m => m.role === "user");
        const previousText = previousUser ? extractRenderableUserText(previousUser.parts) : "";
        const requestedTicket = isNewTicketRequest(previousText);
        if (completedTicket && isSeparateTicketRequest(previousText, completedTicket)) separateFlow = true;
        const separateTicket = separateFlow;
        const parts = getRenderableAssistantParts(message, disableReasoning, customerMode);
        const hasReceipt = customerMode && parts.some(p => p.kind === "ticket" && !!receiptFor(p.draft.requestId));
        if (customerMode && hasReceipt) {
          const submitted = parts.find(p => p.kind === "ticket" && !!receiptFor(p.draft.requestId));
          if (submitted?.kind === "ticket") { completedTicket = submitted.draft; separateFlow = false; }
        } else if (customerMode && parts.some(p => p.kind === "receipt")) {
          completedTicket ||= {};
          separateFlow = false;
        }
        const hasStaleDraft = customerMode && !requestedTicket && parts.some(p =>
          p.kind === "ticket" && !receiptFor(p.draft.requestId));
        const assistantParts = parts.filter(p => {
          // Drop stale draft cards generated on follow-ups, and draft instructions
          // beside a receipt after the customer has already submitted.
          if (customerMode && p.kind === "ticket") {
            const id = p.draft.requestId;
            if (completedTicket && !separateTicket && !receiptFor(id)) return false;
            if ((!requestedTicket && !p.contextual && !receiptFor(id)) || renderedTicketIds.has(id)) return false;
            renderedTicketIds.add(id);
          }
          if (p.kind === "receipt" && draftIds.has(p.requestId)) return false;
          if (hasReceipt && p.kind === "text") return false;
          if (completedTicket && !separateTicket && p.kind === "text" && isRepeatedTicketPrompt(p.text)) return false;
          if (hasStaleDraft && p.kind === "text" && /\b(?:draft|review|confirm|submit|prepared)\b/i.test(p.text)) return false;
          return true;
        });
        if (assistantParts.length === 0) {
          return null;
        }

        return (
          <div
            key={message.id}
            style={{
              alignSelf: "flex-start",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                maxWidth: isMobileViewport ? "100%" : "100%",
              }}
            >
              {assistantParts.map((part) => {
                if (part.kind === "reasoning") {
                  return (
                    <ReasoningPanel
                      key={part.key}
                      text={part.text}
                      isStreaming={part.isStreaming}
                      renderMarkdown={renderMarkdown}
                    />
                  );
                }

                if (part.kind === "receipt") return <TicketReceipt key={part.key} ticketId={part.ticketId} />;
                if (part.kind === "ticket") return <TicketDraft key={part.key} draft={part.draft} confirmedId={receiptFor(part.draft.requestId)}
                  onSubmitted={(id, ticketId) => setReceipts(current => ({ ...current, [id]: ticketId }))} />;

                if (part.kind === "orders") {
                  return <React.Fragment key={part.key}>
                    {part.orders.map(order => customerMode && !initialMessageIds.current.has(message.id)
                      ? <LineReveal key={order.id}><OrderCard order={order} /></LineReveal>
                      : <OrderCard key={order.id} order={order} />)}
                  </React.Fragment>;
                }

                if (part.kind === "tool") {
                  return (
                    <Tool
                      key={part.key}
                      part={part.part}
                      onRespondToApproval={onRespondToToolApproval}
                    />
                  );
                }

                return (
                  <article
                    key={part.key}
                    style={{
                      alignSelf: "flex-start",
                      background: "transparent",
                      border: "none",
                      borderRadius: "0",
                      padding: "0",
                      maxWidth: "100%",
                      color: "#111827",
                      fontSize: isMobileViewport ? "16px" : "15px",
                      lineHeight: 1.5,
                      boxShadow: "none",
                    }}
                  >
                    {customerMode && !initialMessageIds.current.has(message.id)
                      ? <LineReveal>{renderMarkdown(part.text)}</LineReveal>
                      : renderMarkdown(part.text)}
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}

      {customerPending ? <div className="dzd-waiting" role="status" aria-live="polite">
        <span className="dzd-thinking-orb" aria-hidden="true" />
        <span className="dzd-thinking-label">Thinking</span>
        <span className="dzd-thinking-dots" aria-hidden="true"><i /><i /><i /></span>
      </div> : null}

      {!customerMode && showPendingIndicator ? (
        <div
          aria-label="Assistant is responding"
          style={{
            alignSelf: "flex-start",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "18px",
            height: "18px",
          }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "9999px",
              background: "#9ca3af",
              animation: "helpfulChatDotPulse 1.1s ease-in-out infinite",
            }}
          />
        </div>
      ) : null}

      {error ? (
        <p style={{ margin: 0, color: "#b91c1c", fontSize: "14px" }}>
          {customerMode ? "Sorry, something went wrong. Please try again." : error.message}
        </p>
      ) : null}
    </div>
  );
}
