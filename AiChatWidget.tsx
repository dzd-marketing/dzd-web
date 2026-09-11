import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  Tawk.to live-chat loader
 *
 *  MOBILE DASHBOARD FIX
 *  --------------------
 *  The dashboard renders its own fixed bottom tab bar on phones
 *  (`md:hidden fixed bottom-0 h-16 z-50` → 64px, DashboardPage.tsx). Tawk parks
 *  its chat bubble bottom-right with `z-index: 1000000000`, so on mobile the
 *  bubble covered that bar and hid its last tab buttons.
 *
 *  The bubble floats **MOBILE_CLEARANCE px** above the bottom edge (91px right
 *  now — a touch below the app's own mobile FABs, which use `bottom-24` = 96px
 *  in OrdersPageView / Favouritespageview / ServicesPageView). One constant
 *  drives every layer, so re-tuning the height is a single edit.
 *
 *  Three independent layers, because Tawk's DOM differs between embed versions
 *  and it keeps re-writing its own inline styles:
 *
 *   1. `Tawk_API.customStyle.visibility.mobile.yOffset` — Tawk's official API
 *      for exactly this ("widget overlaps a sticky footer / navigation bar").
 *      Read by their own layout code, so it cannot be missed. Applied to phones
 *      site-wide (desktop is untouched).
 *   2. `.tawk-anchor` — we find the element Tawk actually positions (the iframe
 *      or one of its wrappers) and pin it with `bottom: 96px !important`, but
 *      only on `/dashboard` routes (`body.tawk-lift`) and only while the chat
 *      window is collapsed (`body.tawk-maximized` drops it, so an open
 *      conversation still gets the full height).
 *   3. Selector fallback — if layer 2 tagged nothing (unknown embed layout),
 *      CSS targets Tawk's own selectors directly. Gated on
 *      `body:not(.tawk-anchored)` so a wrapper and its iframe are never both
 *      shifted (which would double the offset).
 *
 *  Debug in the browser console:  __dzdTawkDebug()
 * ─────────────────────────────────────────────────────────────────────────────
 */

const STYLE_ID = 'tawk-mobile-offset';

/**
 * How far above the bottom edge the chat bubble floats on phones.
 *
 * ┌─ TUNE ME ─────────────────────────────────────────────────────────────┐
 * │ This single number feeds every layer below (Tawk's customStyle yOffset │
 * │ AND the CSS `bottom`), so change it here only.                        │
 * │                                                                       │
 * │   96 → sits level with the app's own mobile FABs (bottom-24)          │
 * │   91 → 5px lower  ← current                                            │
 * │   84 → 12px lower, still a comfortable 20px gap above the nav         │
 * │   72 → tight: only 8px of daylight above the nav                      │
 * │   64 → bubble touches the nav — don't go below this                   │
 * │                                                                       │
 * │ The dashboard bottom tab bar is 64px tall (`h-16`, DashboardPage.tsx), │
 * │ so anything under ~64px starts covering it again.                     │
 * └───────────────────────────────────────────────────────────────────────┘
 */
const MOBILE_CLEARANCE = 91;

const WIDGET_CSS = `
/* Phones only — the dashboard bottom tab bar doesn't exist from 768px up */
@media (max-width: 767px) {
  /* layer 2: the element Tawk actually positions */
  body.tawk-lift:not(.tawk-maximized) .tawk-anchor {
    bottom: ${MOBILE_CLEARANCE}px !important;
    transition: bottom 0.22s ease-out;
  }

  /* layer 3: nothing tagged → target Tawk's own selectors directly */
  body.tawk-lift:not(.tawk-maximized):not(.tawk-anchored) iframe[title="chat widget"],
  body.tawk-lift:not(.tawk-maximized):not(.tawk-anchored) iframe[src*="embed.tawk.to"],
  body.tawk-lift:not(.tawk-maximized):not(.tawk-anchored) #tawkchat-container,
  body.tawk-lift:not(.tawk-maximized):not(.tawk-anchored) div[class*="widget-visible"] {
    bottom: ${MOBILE_CLEARANCE}px !important;
  }
}
`;

/** every element Tawk.to has been known to use for the widget */
const TAWK_CANDIDATES = [
  'iframe[title="chat widget"]',
  'iframe[src*="embed.tawk.to"]',
  'iframe[src*="tawk"]',
  '[id*="tawkchat"]',
  'div[class*="widget-visible"]',
  'div[class*="widget-hidden"]',
].join(', ');

export default function AIChatWidget() {
  const location = useLocation();

  // The bottom tab bar lives in DashboardPage only — the standalone checkout
  // route (/dashboard/checkout/:id) renders without it, so skip that one.
  const liftWidget =
    location.pathname.startsWith('/dashboard') &&
    !location.pathname.startsWith('/dashboard/checkout');

  /* ── 1. inject the offset CSS (once) ─────────────────────────────────── */
  useEffect(() => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = WIDGET_CSS;
    document.head.appendChild(style);
    return () => {
      document.getElementById(STYLE_ID)?.remove();
    };
  }, []);

  /* ── 2. lift only while inside the dashboard ─────────────────────────── */
  useEffect(() => {
    document.body.classList.toggle('tawk-lift', liftWidget);
    return () => {
      document.body.classList.remove('tawk-lift');
    };
  }, [liftWidget]);

  /* ── 3. load Tawk.to, offset it officially, track its state ──────────── */
  useEffect(() => {
    const w = window as any;

    // Initialise Tawk_API before the script loads
    w.Tawk_API = w.Tawk_API || {};
    w.Tawk_LoadStart = new Date();

    // ── layer 1: Tawk's own API (must be set BEFORE the embed script) ─────
    const prev = w.Tawk_API.customStyle || {};
    w.Tawk_API.customStyle = {
      ...prev,
      visibility: {
        ...(prev.visibility || {}),
        // phones: raise the bubble clear of the dashboard bottom nav
        mobile: { position: 'br', yOffset: MOBILE_CLEARANCE },
      },
    };

    const setMaximised = (on: boolean) => document.body.classList.toggle('tawk-maximized', on);
    w.Tawk_API.onChatMaximized = () => { setMaximised(true); syncAnchor(); };
    w.Tawk_API.onChatMinimized = () => { setMaximised(false); syncAnchor(); };
    w.Tawk_API.onChatHidden = () => setMaximised(false);

    // ── layers 2/3: tag the element Tawk positions ───────────────────────
    let anchor: HTMLElement | null = null;

    const fixedAncestorOf = (node: Element): HTMLElement | null => {
      let el = node as HTMLElement | null;
      while (el && el !== document.body) {
        if (window.getComputedStyle(el).position === 'fixed') return el;
        el = el.parentElement;
      }
      return null;
    };

    const findAnchor = (): HTMLElement | null => {
      const candidates = Array.from(document.querySelectorAll(TAWK_CANDIDATES));
      if (!candidates.length) return null;

      const fixed: HTMLElement[] = [];
      candidates.forEach(node => {
        const el = fixedAncestorOf(node);
        if (el && !fixed.includes(el)) fixed.push(el);
      });
      if (!fixed.length) return null;
      if (fixed.length === 1) return fixed[0];

      // Several positioned wrappers → keep the visible one nearest the
      // bottom-right corner (that's the bubble, not the chat window).
      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      return fixed
        .map(el => {
          const r = el.getBoundingClientRect();
          const hidden = r.width === 0 && r.height === 0 ? 1e6 : 0;
          return { el, score: hidden + (vw - r.right) + (vh - r.bottom) };
        })
        .sort((a, b) => a.score - b.score)[0].el;
    };

    function syncAnchor() {
      const next = document.body.classList.contains('tawk-maximized') ? null : findAnchor();
      if (next === anchor) return;
      anchor?.classList.remove('tawk-anchor');
      anchor = next;
      anchor?.classList.add('tawk-anchor');
      document.body.classList.toggle('tawk-anchored', !!anchor);
    }

    w.Tawk_API.onLoad = () => syncAnchor();
    w.Tawk_API.onChatShown = () => syncAnchor();

    // Tawk injects its iframe a moment after the script runs — watch for it.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new MutationObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(syncAnchor, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    syncAnchor();

    // ── console helper: __dzdTawkDebug() ─────────────────────────────────
    w.__dzdTawkDebug = () => {
      const el = anchor || document.querySelector(TAWK_CANDIDATES);
      const r = el?.getBoundingClientRect();
      return {
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        mobileLiftActive: window.innerWidth < 768 && document.body.classList.contains('tawk-lift'),
        bodyClasses: document.body.className,
        anchored: !!anchor,
        anchorTag: anchor ? `${anchor.tagName}#${anchor.id}.${anchor.className}` : null,
        anchorBottomCss: anchor ? window.getComputedStyle(anchor).bottom : null,
        anchorInlineStyle: anchor?.getAttribute('style') || null,
        candidatesFound: document.querySelectorAll(TAWK_CANDIDATES).length,
        rect: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) } : null,
        customStyle: w.Tawk_API?.customStyle || null,
      };
    };

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://embed.tawk.to/69c96fc742ccda1c37ccbb51/1jktdp9gc';
    script.charset = 'UTF-8';
    script.setAttribute('crossorigin', '*');
    script.addEventListener('load', () => setTimeout(syncAnchor, 300));
    document.head.appendChild(script);

    // Cleanup on unmount
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
      anchor?.classList.remove('tawk-anchor');
      document.body.classList.remove('tawk-maximized', 'tawk-anchored');
      delete w.__dzdTawkDebug;
      // Optional: Hide Tawk.to widget when component unmounts
      if (w.Tawk_API) {
        w.Tawk_API.hideWidget?.();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Return null since Tawk.to renders its own widget
  return null;
}
