import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  🇱🇰 SL AUDIENCE SERVICES — launch poster popup
 *
 *  Shows the marketing poster `public/sl-service-update.png` once per visit:
 *
 *   • every NEW visit (new tab / browser session) → poster shows
 *   • navigating between pages in that visit      → never shows again
 *   • hard reload in the same tab                 → never shows again
 *     (sessionStorage flag `dzd_sl_update_poster_v1`)
 *
 *  Image only — no headline, no copy, no CTA button. Just the poster + the ✕
 *  close button (backdrop click and Escape close it too).
 *
 *  Clicking the poster:
 *   • logged in      → /dashboard/sl-services
 *   • logged out     → /login, and once the login lands them on /dashboard the
 *                      stored intent carries them on to the SL page (10 min TTL)
 *
 *  Defensive bits:
 *   • if the poster file isn't in /public yet the probe 404s and the popup
 *     stays silent — no broken-image box ever reaches a customer
 *   • never interrupts /login or /dashboard/checkout
 *   • opens at 600ms with z-[10001], i.e. in front of PromoPopup (1500ms,
 *     z-[10000]); closing it reveals the Gemini promo exactly as before
 *   • body scroll is only unlocked on close if no other popup is still open
 *
 *  Test it any time with  ?forceslposter=true
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── CONFIGURATION ───────────────────────────────────────────────────────────
export const SL_UPDATE_POPUP_ENABLED = true;

/** the poster — drop it in `DZD MARKETING WEB/public/` */
const POSTER_SRC = '/sl-service-update.png';
const SL_PAGE = '/dashboard/sl-services';

const SESSION_KEY = 'dzd_sl_update_poster_v1';  // "shown already this visit"
const INTENT_KEY = 'dzd_sl_poster_intent_v1';   // "clicked the poster while logged out"
const INTENT_TTL_MS = 10 * 60 * 1000;
const SHOW_DELAY_MS = 600;
const CLOSE_ANIM_MS = 250;

const safeGet = (k: string) => { try { return window.sessionStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string | number) => { try { window.sessionStorage.setItem(k, String(v)); } catch { /* private mode */ } };
const safeRemove = (k: string) => { try { window.sessionStorage.removeItem(k); } catch { /* noop */ } };

const SlUpdatePopup = ({ user }: { user?: any }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const shownOnce = useRef(false);

  const forced = new URLSearchParams(window.location.search).get('forceslposter') === 'true';
  const enabled = SL_UPDATE_POPUP_ENABLED || forced;

  // don't interrupt the login screen or a payment flow
  const blockedRoute =
    location.pathname === '/login' || location.pathname.startsWith('/dashboard/checkout');

  const isAuthenticated = useCallback(() => {
    if (user) return true;
    try {
      return !!(localStorage.getItem('token') && localStorage.getItem('user'));
    } catch {
      return false;
    }
  }, [user]);

  /* ── show once per visit, only after the poster file actually loads ───── */
  useEffect(() => {
    if (!enabled || blockedRoute || shownOnce.current) return;
    if (!forced && safeGet(SESSION_KEY)) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      const probe = new Image();          // preload → no broken-image flash
      probe.onload = () => {
        if (cancelled) return;
        shownOnce.current = true;
        safeSet(SESSION_KEY, Date.now());
        setIsOpen(true);
      };
      probe.onerror = () => { /* poster not uploaded yet → stay silent */ };
      probe.src = POSTER_SRC;
    }, SHOW_DELAY_MS);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [enabled, blockedRoute, forced]);

  /* ── finish the journey after a logged-out click → login → dashboard ──── */
  useEffect(() => {
    const raw = safeGet(INTENT_KEY);
    if (!raw || !isAuthenticated()) return;
    const at = Number(raw);
    if (!at || Date.now() - at > INTENT_TTL_MS) { safeRemove(INTENT_KEY); return; }
    // LoginPage drops a fresh login on /dashboard — hop on to the SL page from there
    if (location.pathname === '/dashboard' || location.pathname === '/dashboard/') {
      safeRemove(INTENT_KEY);
      navigate(SL_PAGE, { replace: true });
    }
  }, [isAuthenticated, location.pathname, navigate]);

  /* ── scroll lock (plays nice with PromoPopup / WhatsAppPopup) ─────────── */
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      const otherPopupOpen = document.querySelector('.promo-backdrop, .wa-popup-root');
      document.body.style.overflow = otherPopupOpen ? 'hidden' : '';
    };
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setIsClosing(prev => {
      if (prev) return prev;
      setTimeout(() => { setIsOpen(false); setIsClosing(false); }, CLOSE_ANIM_MS);
      return true;
    });
  }, []);

  /* ── Escape closes ────────────────────────────────────────────────────── */
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleClose]);

  /* ── poster click: SL page if logged in, otherwise login (then SL page) ─ */
  const handlePosterClick = () => {
    safeSet(SESSION_KEY, Date.now());
    setIsOpen(false);
    setIsClosing(false);
    if (isAuthenticated()) {
      navigate(SL_PAGE);
    } else {
      safeSet(INTENT_KEY, Date.now());
      navigate('/login');
    }
  };

  if (!enabled || !isOpen) return null;

  return (
    <>
      <style>{`
        @keyframes slp-fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slp-pop-in {
          from { opacity: 0; transform: scale(.94) translateY(10px) }
          to   { opacity: 1; transform: scale(1) translateY(0) }
        }
        @keyframes slp-pop-out {
          from { opacity: 1; transform: scale(1) }
          to   { opacity: 0; transform: scale(.95) }
        }
        .slp-backdrop {
          animation: slp-fade-in .25s ease-out forwards;
          background: rgba(2, 6, 23, .78);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
        }
        .slp-card {
          animation: ${isClosing
            ? `slp-pop-out ${CLOSE_ANIM_MS}ms ease-in forwards`
            : 'slp-pop-in .38s cubic-bezier(.34,1.56,.64,1) forwards'};
        }
        /* poster is responsive but never taller than the viewport */
        .slp-poster {
          max-height: 86vh;
          max-width: 92vw;
          width: auto;
          height: auto;
        }
        @media (min-width: 640px)  { .slp-poster { max-width: 440px } }
        @media (min-width: 768px)  { .slp-poster { max-width: 480px; max-height: 84vh } }
        @media (min-width: 1024px) { .slp-poster { max-width: 520px } }
      `}</style>

      <div
        className="slp-backdrop fixed inset-0 z-[10001] flex items-center justify-center p-3 sm:p-4"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-label="New Sri Lankan Audience Services"
        data-testid="sl-update-popup"
      >
        <div className="slp-card relative" onClick={e => e.stopPropagation()}>
          {/* close */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            data-testid="sl-update-close"
            className="absolute -top-2.5 -right-2.5 sm:-top-3 sm:-right-3 z-10 w-9 h-9 rounded-full bg-black/70 border border-white/25 text-white text-xl leading-none flex items-center justify-center hover:bg-red-500 hover:border-red-500 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-lg"
          >
            &times;
          </button>

          {/* the poster — the whole image is the click target */}
          <button
            type="button"
            onClick={handlePosterClick}
            aria-label="Open Sri Lankan Audience Services"
            data-testid="sl-update-poster"
            className="block p-0 border-0 bg-transparent cursor-pointer rounded-[1.25rem] sm:rounded-3xl overflow-hidden shadow-2xl shadow-black/50 ring-1 ring-white/15 transition-transform duration-300 hover:scale-[1.015] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <img
              src={POSTER_SRC}
              alt="New Sri Lankan Audience Services — Sri Lanka follows, monetization views and TikTok packages"
              draggable={false}
              className="slp-poster block object-contain select-none"
            />
          </button>
        </div>
      </div>
    </>
  );
};

export default SlUpdatePopup;
