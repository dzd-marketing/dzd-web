import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const STYLE_ID = 'tawk-mobile-offset';
const NAV_CLEARANCE = 80;

const WIDGET_CSS = `
/* Phones only, dashboard only, chat bubble (not the opened window) */
@media (max-width: 767px) {
  body.tawk-lift:not(.tawk-maximized) .tawk-anchor {
    bottom: ${NAV_CLEARANCE}px !important;
    transition: bottom 0.22s ease-out;
  }
}
`;

const TAWK_IFRAME_SELECTOR = 'iframe[title="chat widget"], iframe[src*="embed.tawk.to"]';

export default function AIChatWidget() {
  const location = useLocation();

  const liftWidget =
    location.pathname.startsWith('/dashboard') &&
    !location.pathname.startsWith('/dashboard/checkout');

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

  useEffect(() => {
    document.body.classList.toggle('tawk-lift', liftWidget);
    return () => {
      document.body.classList.remove('tawk-lift');
    };
  }, [liftWidget]);

  useEffect(() => {
    const w = window as any;

    w.Tawk_API = w.Tawk_API || {};
    w.Tawk_LoadStart = new Date();

    const setMaximised = (on: boolean) => document.body.classList.toggle('tawk-maximized', on);
    w.Tawk_API.onChatMaximized = () => setMaximised(true);
    w.Tawk_API.onChatMinimized = () => setMaximised(false);
    w.Tawk_API.onChatHidden = () => setMaximised(false);

    let anchor: HTMLElement | null = null;

    const findAnchor = (): HTMLElement | null => {
      const iframe = document.querySelector<HTMLElement>(TAWK_IFRAME_SELECTOR);
      if (!iframe) return null;
      let el: HTMLElement | null = iframe;
      while (el && el !== document.body) {
        if (window.getComputedStyle(el).position === 'fixed') return el;
        el = el.parentElement;
      }
      return iframe; 
    };

    const syncAnchor = () => {
      const next = findAnchor();
      if (next === anchor) return;
      anchor?.classList.remove('tawk-anchor');
      anchor = next;
      anchor?.classList.add('tawk-anchor');
    };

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
      document.body.classList.remove('tawk-maximized');
      // Optional: Hide Tawk.to widget when component unmounts
      if (w.Tawk_API) {
        w.Tawk_API.hideWidget?.();
      }
    };
  }, []);

  // Return null since Tawk.to renders its own widget
  return null;
}
