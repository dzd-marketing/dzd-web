import React, { useState, useEffect } from 'react';

// ─── CONFIGURATION TOGGLES ──────────────────────────────────────────────────
// Set this to true to enable the main promotional popup modal
export const PROMO_POPUP_ENABLED = true;

// Set this to true to enable the floating promotional bubble above the chat widget
export const PROMO_BUBBLE_ENABLED = true;

const GeminiIcon = ({ className = "w-5 h-5 fill-purple-400 animate-pulse" }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    className={className}
    style={{ animationDuration: '3s' }}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12 2c-.1 3-.5 5.5-2.5 7.5S5 11.9 2 12c3 .1 5.5.5 7.5 2.5s2.4 4.5 2.5 7.5c.1-3 .5-5.5 2.5-7.5S19 12.1 22 12c-3-.1-5.5-.5-7.5-2.5S12.1 4 12 2z"/>
  </svg>
);

const PromoPopup: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  
  const [showBubble, setShowBubble] = useState(false);
  const [bubbleClosing, setBubbleClosing] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const forceShow = urlParams.get('forcepromo') === 'true';

    const today = new Date().toDateString();

    // 1. Initialize Main Popup
    if (PROMO_POPUP_ENABLED || forceShow) {
      const hasSeenPopup = localStorage.getItem('gemini_promo_seen');
      if (hasSeenPopup !== today || forceShow) {
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 1500);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const forceShow = urlParams.get('forcepromo') === 'true';

    const today = new Date().toDateString();

    // 2. Initialize Floating Bubble (only if not already dismissed today)
    if (PROMO_BUBBLE_ENABLED || forceShow) {
      const hasDismissedBubble = localStorage.getItem('gemini_bubble_dismissed');
      if (hasDismissedBubble !== today || forceShow) {
        // Show bubble after 3 seconds (slightly after the main popup if it opens)
        const timer = setTimeout(() => {
          setShowBubble(true);
        }, 3000);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  // Lock body scroll when popup modal is active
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
    localStorage.setItem('gemini_promo_seen', new Date().toDateString());
    
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
    }, 300);
  };

  const handleDismissBubble = () => {
    if (bubbleClosing) return;
    setBubbleClosing(true);
    localStorage.setItem('gemini_bubble_dismissed', new Date().toDateString());
    
    setTimeout(() => {
      setShowBubble(false);
      setBubbleClosing(false);
    }, 300);
  };

  const handleRedirect = () => {
    const phone = '94753948303';
    const text = encodeURIComponent('Gemini 18');
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <style>{`
        @keyframes promo-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes promo-scale-up {
          from { opacity: 0; transform: scale(0.97); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes promo-scale-down {
          from { opacity: 1; transform: scale(1); }
          to { opacity: 0; transform: scale(0.97); }
        }
        @keyframes bubble-slide-up {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes bubble-slide-down {
          from { transform: translateY(0); opacity: 1; }
          to { transform: translateY(20px); opacity: 0; }
        }
        
        .promo-backdrop {
          animation: promo-fade-in 0.3s ease-out forwards;
          background: rgba(2, 6, 23, 0.95);
          backdrop-filter: blur(12px);
        }
        
        .promo-container {
          animation: ${isClosing ? 'promo-scale-down 0.25s ease-in forwards' : 'promo-scale-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards'};
        }

        .bubble-container {
          animation: ${bubbleClosing ? 'bubble-slide-down 0.25s ease-in forwards' : 'bubble-slide-up 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards'};
          box-shadow: 0 10px 25px -5px rgba(139, 92, 246, 0.25), 0 8px 10px -6px rgba(139, 92, 246, 0.15);
        }
      `}</style>

      {/* ─── 1. FULL-SCREEN PROMO POPUP MODAL ─── */}
      {isOpen && (
        <div 
          className="promo-backdrop fixed inset-0 z-[10000] flex flex-col items-center justify-center p-6 md:p-12"
          onClick={handleClose}
        >
          {/* Close button at the top-right corner of the screen */}
          <button
            onClick={handleClose}
            className="absolute top-6 right-6 z-20 w-12 h-12 rounded-full bg-white/10 border border-white/20 text-white flex items-center justify-center text-3xl font-light hover:bg-red-500 hover:border-red-500 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            aria-label="Close promotion"
          >
            &times;
          </button>

          {/* Centered cinematic showcase wrapper */}
          <div 
            className="promo-container w-full max-w-4xl h-full max-h-[85vh] flex flex-col items-center justify-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header label with Gemini Icon on the left */}
            <div className="flex items-center gap-2 text-white self-start md:self-center px-1">
              <GeminiIcon className="w-5 h-5 fill-purple-400 animate-pulse" />
              <span className="text-xs font-black tracking-[0.2em] text-purple-400 uppercase">
                GEMINI EXCLUSIVE OFFER
              </span>
            </div>

            {/* Clickable Image Banner */}
            <div 
              className="relative overflow-hidden cursor-pointer group rounded-2xl border border-white/10 shadow-2xl bg-[#090d16] flex items-center justify-center max-w-full max-h-[60vh]"
              onClick={handleRedirect}
            >
              <img 
                src="/gemini-promo.jpg" 
                alt="Gemini Pro Promotion" 
                className="max-w-full max-h-[60vh] object-contain rounded-2xl group-hover:scale-[1.01] transition-transform duration-700 ease-out" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            </div>

            {/* Glowing CTA Button with Gemini Icon on the left */}
            <button
              onClick={handleRedirect}
              className="w-full max-w-md py-4 px-8 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 text-white font-black text-base uppercase tracking-widest rounded-xl flex items-center justify-center gap-3 hover:shadow-lg hover:shadow-purple-500/40 hover:brightness-110 hover:scale-[1.03] active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-xl shadow-purple-500/10 border border-white/10"
            >
              <GeminiIcon className="w-6 h-6 fill-white animate-pulse" />
              GET IT NOW
            </button>
          </div>
        </div>
      )}

      {/* ─── 2. FLOATING PROMOTION BUBBLE (LEFT SIDE) ─── */}
      {showBubble && (
        <div 
          className="bubble-container fixed bottom-24 left-6 z-[9990] flex items-center gap-3 bg-[#0d1322]/95 border border-purple-500/40 text-white pl-4 pr-3 py-2.5 rounded-full cursor-pointer hover:bg-[#131b30] hover:border-purple-400 hover:scale-[1.03] active:scale-[0.98] transition-all duration-300"
          onClick={handleRedirect}
        >
          {/* Sparkle Icon on the left */}
          <GeminiIcon />

          {/* Text Message */}
          <span className="text-xs font-semibold tracking-wide text-purple-100 select-none pr-1">
            Gemini Pro available now! Click to buy
          </span>

          {/* Close Bubble Button */}
          <button 
            className="w-5 h-5 rounded-full bg-white/10 text-white/70 hover:bg-red-500/20 hover:text-red-400 flex items-center justify-center text-sm transition-colors cursor-pointer font-bold"
            onClick={(e) => {
              e.stopPropagation(); // Avoid triggering the WhatsApp redirect
              handleDismissBubble();
            }}
            aria-label="Dismiss bubble"
          >
            &times;
          </button>
        </div>
      )}
    </>
  );
};

export default PromoPopup;
