import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  🇱🇰 SL AUDIENCE SERVICES — launch poster popup
 *
 *  Shows the marketing poster `public/sl-service-update.png` the same way the
 *  Gemini promo used to:
 *
 *   • every page load / refresh → poster appears (1.5s after load, pop-in)
 *   • navigating between pages inside the app → never re-appears, because the
 *     component is mounted once in App.tsx and an SPA route change doesn't
 *     remount it — so it can't nag the customer while they browse
 *   • no sessionStorage / localStorage suppression, nothing to clear
 *
 *  Image only — no headline, no copy, no CTA button. Just the poster + the ✕
 *  close button (backdrop click and Escape close it too).
 *
 *  Clicking the poster:
 *   • logged in  → /dashboard/sl-services
 *   • logged out → /login, and once the login lands them on /dashboard the
 *                  stored intent carries them on to the SL page (10 min TTL)
 *
 *  Defensive bits:
 *   • the poster is preloaded first — if the PNG isn't in /public yet the probe
 *     fails and the popup stays silent (no broken-image box ever ships)
 *   • never interrupts /login, /dashboard/checkout/*, or the SL page itself
 *     (no point advertising the page the customer is already on)
 *   • body scroll is only unlocked on close if another popup is still open
 *
 *  Managed separately from the Gemini promo — see the toggles below and
 *  PROMO_POPUP_ENABLED / PROMO_FLOATING_BUTTON_ENABLED in PromoPopup.tsx
 *  (both currently false, so this poster owns the screen).
 *
 *  Test it any time with  ?forceslposter=true
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── CONFIGURATION ───────────────────────────────────────────────────────────
/** master switch for the SL poster popup */
export const SL_UPDATE_POPUP_ENABLED = true;

/** the poster — drop it in `DZD MARKETING WEB/public/` */
const POSTER_SRC = '/sl-service-update.png';
const SL_PAGE = '/dashboard/sl-services';

/** Gemini-popup timing: appears shortly after the page settles */
const SHOW_DELAY_MS = 1500;
const CLOSE_ANIM_MS = 250;

const INTENT_KEY = 'dzd_sl_poster_intent_v1';   // "clicked the poster while logged out"
const INTENT_TTL_MS = 10 * 60 * 1000;

const safeGet = (k: string) => { try { return window.sessionStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string | number) => { try { window.sessionStorage.setItem(k, String(v)); } catch { /* private mode */ } };
const safeRemove = (k: string) => { try { window.sessionStorage.removeItem(k); } catch { /* noop */ } };

const SlUpdatePopup = ({ user }: { user?: any }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const shownOnce = useRef(false);   // one appearance per page load, not per route

  const forced = new URLSearchParams(window.location.search).get('forceslposter') === 'true';
  const enabled = SL_UPDATE_POPUP_ENABLED || forced;

  // don't interrupt the login screen, a payment flow, or the SL page itself
  const blockedRoute =
    location.pathname === '/login' ||
    location.pathname.startsWith('/dashboard/checkout') ||
    (!forced && location.pathname.startsWith(SL_PAGE));

  const isAuthenticated = useCallback(() => {
    if (user) return true;
    try {
      return !!(localStorage.getItem('token') && localStorage.getItem('user'));
    } catch {
      return false;
    }
  }, [user]);

  /* ── show on every page load, only after the poster file actually loads ── */
  useEffect(() => {
    if (!enabled || blockedRoute || shownOnce.current) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      const probe = new Image();          // preload → no broken-image flash
      probe.onload = () => {
        if (cancelled || shownOnce.current) return;
        shownOnce.current = true;
        setIsOpen(true);
      };
      probe.onerror = () => { /* poster not uploaded yet → stay silent */ };
      probe.src = POSTER_SRC;
    }, SHOW_DELAY_MS);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [enabled, blockedRoute]);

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

  /* ── scroll lock (plays nice with the other popups) ───────────────────── */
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
