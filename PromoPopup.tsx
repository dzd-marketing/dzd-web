import React, { useState, useEffect } from 'react';

// ─── CONFIGURATION TOGGLE ──────────────────────────────────────────────────
// Set this to true to enable the popup and the floating button, or false to disable them completely.
export const PROMO_POPUP_ENABLED = false;

const PromoPopup: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    // Check if we have a force flag in URL query parameters for testing (?forcepromo=true)
    const urlParams = new URLSearchParams(window.location.search);
    const forceShow = urlParams.get('forcepromo') === 'true';

    // If disabled in config and not forced, do not show
    if (!PROMO_POPUP_ENABLED && !forceShow) return;

    // Show popup automatically after 1.5 seconds delay on initial load (removed the 24-hour limit)
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  // Lock body scroll when popup is active
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    
    // Allow animation to complete before removing from DOM
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
    }, 300);
  };

  const handleRedirect = () => {
    const phone = '94753948303';
    const text = encodeURIComponent('Gemini 18');
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  if (!PROMO_POPUP_ENABLED) {
    // Check if we have a force flag in URL query parameters for testing (?forcepromo=true) even when disabled
    const urlParams = new URLSearchParams(window.location.search);
    const forceShow = urlParams.get('forcepromo') === 'true';
    if (!forceShow) return null;
  }

  return (
    <>
      {/* Dynamic Keyframe Animations */}
      <style>{`
        @keyframes promo-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes promo-scale-up {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes promo-scale-down {
          from { opacity: 1; transform: scale(1); }
          to { opacity: 0; transform: scale(0.95); }
        }
        @keyframes promo-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        
        .promo-backdrop {
          animation: promo-fade-in 0.3s ease-out forwards;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(4px);
        }
        
        .promo-card {
          animation: ${isClosing ? 'promo-scale-down 0.25s ease-in forwards' : 'promo-scale-up 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards'};
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(139, 92, 246, 0.15);
        }

        .promo-floating-btn {
          animation: promo-float 3s ease-in-out infinite;
        }
      `}</style>

      {/* Floating Gemini Button on Left */}
      <div className="fixed left-6 bottom-36 md:bottom-44 z-[998] group">
        <button
          onClick={() => setIsOpen(true)}
          className="promo-floating-btn w-14 h-14 rounded-full bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 border border-white/20 text-white flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.4)] hover:shadow-[0_0_35px_rgba(139,92,246,0.8)] hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer"
          title="Gemini Pro Offer"
          aria-label="Open Gemini Pro Offer"
        >
          {/* Detailed Google Gemini 3-Star SVG Constellation */}
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-white animate-pulse" xmlns="http://www.w3.org/2000/svg">
            {/* Main large sparkle */}
            <path d="M12 3c.18 4.09 3.41 7.32 7.5 7.5-4.09.18-7.32 3.41-7.5 7.5-.18-4.09-3.41-7.32-7.5-7.5 4.09-.18 7.32-3.41 7.5-7.5z" />
            {/* Top-left small sparkle */}
            <path d="M6 7.5c.09 2.05 1.7 3.66 3.75 3.75-2.05.09-3.66 1.7-3.75 3.75-.09-2.05-1.7-3.66-3.75-3.75 2.05-.09 3.66-1.7 3.75-3.75z" opacity="0.75" />
            {/* Bottom-right medium sparkle */}
            <path d="M18 14.5c.07 1.64 1.36 2.93 3 3-1.64.07-2.93 1.36-3 3-.07-1.64-1.36-2.93-3-3 1.64-.07 2.93-1.36 3-3z" opacity="0.85" />
          </svg>
        </button>

        {/* Hover Tooltip (expands to the right) */}
        <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-slate-950/95 border border-white/10 text-white text-[10px] font-black tracking-widest uppercase px-3.5 py-2 rounded-xl whitespace-nowrap opacity-0 pointer-events-none translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 shadow-2xl">
          ✦ Gemini Pro Offer
        </span>
      </div>

      {/* Modal Popup Dialog (rendered when isOpen is true) */}
      {isOpen && (
        <div 
          className="promo-backdrop fixed inset-0 z-[10000] flex items-center justify-center p-4"
          onClick={handleClose}
        >
          {/* Card Container */}
          <div 
            className="promo-card relative w-full max-w-lg bg-[#0b0f19] border border-white/10 rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()} // Prevent close on clicking card content
          >
            {/* Close Button */}
            <button
              onClick={handleClose}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center text-lg hover:bg-red-500 hover:border-red-500 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              aria-label="Close promotion"
            >
              &times;
            </button>

            {/* Banner Image (entire image is clickable) */}
            <div 
              className="relative overflow-hidden cursor-pointer group"
              onClick={handleRedirect}
            >
              <img 
                src="/gemini-promo.jpg" 
                alt="Gemini Pro Promotion" 
                className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-out" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            </div>

            {/* Bottom Call-To-Action Button */}
            <div className="p-4 bg-slate-950/90 border-t border-white/5 flex flex-col items-center gap-3">
              <button
                onClick={handleRedirect}
                className="w-full py-3.5 px-6 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 text-white font-extrabold text-sm uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-purple-500/30 hover:brightness-110 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" fill="white" className="w-5 h-5" aria-hidden="true">
                  <path d="M19.077 4.928C17.191 3.041 14.683 2 12.006 2 6.657 2 2.303 6.352 2.3 11.7c-.001 1.703.444 3.371 1.286 4.846L2 22l5.386-1.521A9.685 9.685 0 0 0 12.01 21.9h.004c5.347 0 9.702-4.353 9.705-9.701.001-2.593-1.035-5.111-2.922-6.986-.245-.245-.498-.481-.72-.685zm-7.071 14.97h-.003a8.04 8.04 0 0 1-4.098-1.123l-.294-.175-3.048.861.822-3.004-.191-.308A8.049 8.049 0 0 1 3.95 11.7c.003-4.434 3.607-8.041 8.059-8.041 2.153 0 4.175.839 5.696 2.362a7.985 7.985 0 0 1 2.356 5.68c-.003 4.435-3.608 8.042-8.055 8.097zm4.404-6.023c-.242-.121-1.432-.707-1.654-.787-.222-.08-.384-.121-.545.121-.161.242-.626.787-.767.949-.141.162-.282.182-.524.061-.242-.121-1.022-.377-1.947-1.201-.719-.642-1.205-1.434-1.346-1.676-.141-.242-.015-.373.106-.493.109-.108.242-.283.363-.424.121-.141.161-.242.242-.404.08-.162.04-.303-.02-.424-.061-.121-.545-1.315-.747-1.799-.197-.472-.398-.408-.545-.416l-.465-.008a.892.892 0 0 0-.646.303c-.222.242-.848.829-.848 2.022s.868 2.345.989 2.507c.121.162 1.709 2.609 4.14 3.658.579.25 1.031.399 1.382.511.581.185 1.11.159 1.528.097.466-.07 1.433-.586 1.634-1.152.202-.565.202-1.049.141-1.15-.06-.101-.222-.162-.464-.283z" />
                </svg>
                GET IT NOW
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PromoPopup;
