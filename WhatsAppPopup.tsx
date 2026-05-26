import React, { useState, useEffect, useRef } from 'react';

interface WhatsAppPopupProps {
  whatsappLink: string;
  memberCount?: string;
  subtitle?: string;
}

const WhatsAppPopup: React.FC<WhatsAppPopupProps> = ({
  whatsappLink,
  memberCount = '2.4k',
  subtitle = 'Exclusive deals & updates',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const AUTO_DISMISS_MS = 10000;

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const hasVisited = localStorage.getItem('wa_popup_seen');
    const today = new Date().toDateString();
    if (hasVisited === today) return;

    const showTimer = setTimeout(() => setIsVisible(true), 2 * 60 * 1000);
    return () => clearTimeout(showTimer);
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const dismissTimer = setTimeout(() => handleClose(), AUTO_DISMISS_MS);
    return () => clearTimeout(dismissTimer);
  }, [isVisible]);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    localStorage.setItem('wa_popup_seen', new Date().toDateString());
    setTimeout(() => {
      setIsVisible(false);
      setIsClosing(false);
    }, 350);
  };

  const handleJoin = () => {
    window.open(whatsappLink, '_blank', 'noopener,noreferrer');
    handleClose();
  };

  if (!isVisible) return null;

  const WaIcon = () => (
    <svg viewBox="0 0 24 24" fill="white" width="26" height="26" aria-hidden="true">
      <path d="M19.077 4.928C17.191 3.041 14.683 2 12.006 2 6.657 2 2.303 6.352 2.3 11.7c-.001 1.703.444 3.371 1.286 4.846L2 22l5.386-1.521A9.685 9.685 0 0 0 12.01 21.9h.004c5.347 0 9.702-4.353 9.705-9.701.001-2.593-1.035-5.111-2.922-6.986-.245-.245-.498-.481-.72-.685zm-7.071 14.97h-.003a8.04 8.04 0 0 1-4.098-1.123l-.294-.175-3.048.861.822-3.004-.191-.308A8.049 8.049 0 0 1 3.95 11.7c.003-4.434 3.607-8.041 8.059-8.041 2.153 0 4.175.839 5.696 2.362a7.985 7.985 0 0 1 2.356 5.68c-.003 4.435-3.608 8.042-8.055 8.097zm4.404-6.023c-.242-.121-1.432-.707-1.654-.787-.222-.08-.384-.121-.545.121-.161.242-.626.787-.767.949-.141.162-.282.182-.524.061-.242-.121-1.022-.377-1.947-1.201-.719-.642-1.205-1.434-1.346-1.676-.141-.242-.015-.373.106-.493.109-.108.242-.283.363-.424.121-.141.161-.242.242-.404.08-.162.04-.303-.02-.424-.061-.121-.545-1.315-.747-1.799-.197-.472-.398-.408-.545-.416l-.465-.008a.892.892 0 0 0-.646.303c-.222.242-.848.829-.848 2.022s.868 2.345.989 2.507c.121.162 1.709 2.609 4.14 3.658.579.25 1.031.399 1.382.511.581.185 1.11.159 1.528.097.466-.07 1.433-.586 1.634-1.152.202-.565.202-1.049.141-1.15-.06-.101-.222-.162-.464-.283z" />
    </svg>
  );

  const perks = [
    { icon: '🏷️', label: 'Exclusive deals' },
    { icon: '🔔', label: 'Instant alerts' },
    { icon: '⚡', label: 'Early access' },
    { icon: '👥', label: 'Community' },
  ];

  const avatarColors = ['#9FE1CB', '#5DCAA5', '#1D9E75'];
  const avatarLetters = ['A', 'B', 'C'];

  return (
    <>
      <style>{`
        @keyframes wa-slide-up {
          from { transform: translateY(24px); opacity: 0; }
          to   { transform: translateY(0);   opacity: 1; }
        }
        @keyframes wa-slide-down {
          from { transform: translateY(0);   opacity: 1; }
          to   { transform: translateY(24px); opacity: 0; }
        }
        @keyframes wa-progress {
          from { width: 100%; }
          to   { width: 0%;   }
        }

        .wa-popup-root {
          position: fixed;
          z-index: 9999;
          font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }

        /* Desktop — bottom-left */
        @media (min-width: 768px) {
          .wa-popup-root {
            bottom: 28px;
            left: 28px;
            width: 380px;
          }
        }

        /* Mobile — bottom center (full width minus margin) */
        @media (max-width: 767px) {
          .wa-popup-root {
            bottom: 16px;
            left: 12px;
            right: 12px;
          }
        }

        .wa-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.10), 0 2px 8px rgba(0, 0, 0, 0.06);
          animation: ${isClosing ? 'wa-slide-down 0.35s cubic-bezier(0.4,0,1,1) forwards' : 'wa-slide-up 0.45s cubic-bezier(0.22,1,0.36,1)'};
        }

        @media (prefers-color-scheme: dark) {
          .wa-card {
            background: #1a1f2e;
            border-color: rgba(255,255,255,0.08);
            box-shadow: 0 8px 32px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.2);
          }
          .wa-title  { color: #f1f5f9 !important; }
          .wa-sub    { color: #94a3b8 !important; }
          .wa-perk   { background: rgba(255,255,255,0.05) !important; color: #94a3b8 !important; border-color: rgba(255,255,255,0.08) !important; }
          .wa-close  { background: rgba(255,255,255,0.06) !important; border-color: rgba(255,255,255,0.10) !important; color: #94a3b8 !important; }
          .wa-close:hover { background: rgba(239,68,68,0.15) !important; border-color: rgba(239,68,68,0.4) !important; color: #f87171 !important; }
          .wa-member { color: #94a3b8 !important; }
          .wa-progress-track { background: rgba(255,255,255,0.06) !important; }
        }

        .wa-top-bar {
          height: 3px;
          background: linear-gradient(90deg, #25d366 0%, #128C7E 100%);
        }

        /* ── Desktop inner layout ── */
        .wa-inner-desktop {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 44px 16px 16px;
          position: relative;
        }

        /* ── Mobile inner layout ── */
        .wa-inner-mobile {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 16px;
        }
        .wa-top-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        /* WA brand icon bubble */
        .wa-icon-bubble {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: #25d366;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        /* Text */
        .wa-text-block { flex: 1; min-width: 0; }
        .wa-title {
          font-size: 14px;
          font-weight: 600;
          color: #0f172a;
          display: flex;
          align-items: center;
          gap: 6px;
          margin: 0 0 3px;
          flex-wrap: wrap;
        }
        .wa-sub {
          font-size: 12px;
          color: #64748b;
          margin: 0;
        }

        /* Badge */
        .wa-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 10px;
          font-weight: 600;
          background: #dcfce7;
          color: #15803d;
          border: 1px solid #bbf7d0;
          border-radius: 50px;
          padding: 2px 7px;
          letter-spacing: 0.02em;
          text-transform: uppercase;
        }

        /* Members row */
        .wa-member-row {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 6px;
        }
        .wa-avatars { display: flex; }
        .wa-av {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 1.5px solid #ffffff;
          margin-left: -5px;
          font-size: 8px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #065f46;
        }
        .wa-av:first-child { margin-left: 0; }
        .wa-member {
          font-size: 11px;
          color: #64748b;
          margin: 0;
        }

        /* Perks grid (mobile only) */
        .wa-perks {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .wa-perk {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 8px 10px;
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          color: #475569;
        }
        .wa-perk-emoji { font-size: 14px; line-height: 1; }

        /* Join button */
        .wa-join-btn {
          background: #25d366;
          color: #ffffff;
          border: none;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 600;
          padding: 10px 18px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background 0.18s, transform 0.12s;
          font-family: inherit;
        }
        .wa-join-btn:hover  { background: #1eb358; }
        .wa-join-btn:active { transform: scale(0.97); }

        .wa-join-btn-mobile {
          width: 100%;
          padding: 12px 18px;
          font-size: 14px;
          border-radius: 12px;
        }

        /* Close button */
        .wa-close {
          position: absolute;
          top: 12px;
          right: 12px;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          color: #64748b;
          font-size: 16px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.18s, border-color 0.18s, color 0.18s;
          padding: 0;
          line-height: 1;
          font-family: inherit;
        }
        .wa-close:hover {
          background: #fee2e2;
          border-color: #fca5a5;
          color: #ef4444;
        }

        .wa-close-inline {
          position: relative;
          top: auto;
          right: auto;
          flex-shrink: 0;
        }

        /* Progress bar */
        .wa-progress-track {
          height: 3px;
          background: #f1f5f9;
        }
        .wa-progress-fill {
          height: 3px;
          background: linear-gradient(90deg, #25d366, #128C7E);
          animation: wa-progress ${AUTO_DISMISS_MS}ms linear forwards;
          transform-origin: left;
        }
      `}</style>

      <div className="wa-popup-root" role="dialog" aria-label="Join our WhatsApp channel">
        <div className="wa-card">
          <div className="wa-top-bar" />

          {isMobile ? (
            /* ── MOBILE LAYOUT ── */
            <div className="wa-inner-mobile">
              <div className="wa-top-row">
                <div className="wa-icon-bubble">
                  <WaIcon />
                </div>

                <div className="wa-text-block">
                  <p className="wa-title">
                    WhatsApp channel
                    <span className="wa-badge">✦ New</span>
                  </p>
                  <p className="wa-sub">{memberCount} members · Free to join</p>
                </div>

                <button
                  className="wa-close wa-close-inline"
                  onClick={handleClose}
                  aria-label="Close popup"
                >
                  ×
                </button>
              </div>

              <div className="wa-perks">
                {perks.map((p) => (
                  <div className="wa-perk" key={p.label}>
                    <span className="wa-perk-emoji">{p.icon}</span>
                    {p.label}
                  </div>
                ))}
              </div>

              <button className="wa-join-btn wa-join-btn-mobile" onClick={handleJoin}>
                <WaIcon /> Join the channel
              </button>
            </div>
          ) : (
            /* ── DESKTOP LAYOUT ── */
            <div className="wa-inner-desktop">
              <div className="wa-icon-bubble">
                <WaIcon />
              </div>

              <div className="wa-text-block">
                <p className="wa-title">
                  WhatsApp channel
                  <span className="wa-badge">✦ New</span>
                </p>
                <p className="wa-sub">{subtitle}</p>
                <div className="wa-member-row">
                  <div className="wa-avatars">
                    {avatarColors.map((color, i) => (
                      <div
                        key={i}
                        className="wa-av"
                        style={{ background: color }}
                        aria-hidden="true"
                      >
                        {avatarLetters[i]}
                      </div>
                    ))}
                  </div>
                  <p className="wa-member">{memberCount} members</p>
                </div>
              </div>

              <button className="wa-join-btn" onClick={handleJoin}>
                Join now
              </button>

              <button
                className="wa-close"
                onClick={handleClose}
                aria-label="Close popup"
              >
                ×
              </button>
            </div>
          )}

          <div className="wa-progress-track">
            <div className="wa-progress-fill" ref={progressRef} />
          </div>
        </div>
      </div>
    </>
  );
};

export default WhatsAppPopup;
