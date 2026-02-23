import React, { useState, useEffect } from 'react';

interface WhatsAppPopupProps {
  whatsappLink: string;
}

const WhatsAppPopup: React.FC<WhatsAppPopupProps> = ({ whatsappLink }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    // Check if user has visited before
    const hasVisited = localStorage.getItem('whatsapp_popup_seen');
    const today = new Date().toDateString();
    
    if (hasVisited !== today) {
      // Show popup after 3 seconds
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    setIsClosing(true);
    localStorage.setItem('whatsapp_popup_seen', new Date().toDateString());
    
    setTimeout(() => {
      setIsVisible(false);
      setIsClosing(false);
    }, 300);
  };

  const handleJoin = () => {
    window.open(whatsappLink, '_blank');
    handleClose();
  };

  if (!isVisible) return null;

  return (
    <>
      <style>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%) translateX(-50%);
            opacity: 0;
          }
          to {
            transform: translateY(0) translateX(-50%);
            opacity: 1;
          }
        }
        
        @keyframes slideDown {
          from {
            transform: translateY(0) translateX(-50%);
            opacity: 1;
          }
          to {
            transform: translateY(100%) translateX(-50%);
            opacity: 0;
          }
        }
        
        @keyframes float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-5px);
          }
        }
        
        @keyframes glow {
          0%, 100% {
            box-shadow: 0 10px 30px -10px rgba(37, 211, 102, 0.3);
          }
          50% {
            box-shadow: 0 20px 40px -10px rgba(37, 211, 102, 0.6);
          }
        }
        
        .whatsapp-popup-container {
          position: fixed;
          bottom: 90px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9999;
          width: 90%;
          max-width: 360px;
          animation: ${isClosing ? 'slideDown 0.3s ease forwards' : 'slideUp 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)'};
        }
        
        /* Desktop positioning */
        @media (min-width: 768px) {
          .whatsapp-popup-container {
            bottom: 30px;
            left: auto;
            right: 30px;
            transform: none;
            animation: ${isClosing ? 'slideRight 0.3s ease forwards' : 'slideLeft 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)'};
          }
          
          @keyframes slideLeft {
            from {
              transform: translateX(100%);
              opacity: 0;
            }
            to {
              transform: translateX(0);
              opacity: 1;
            }
          }
          
          @keyframes slideRight {
            from {
              transform: translateX(0);
              opacity: 1;
            }
            to {
              transform: translateX(100%);
              opacity: 0;
            }
          }
        }
        
        .whatsapp-popup-card {
          background: linear-gradient(135deg, #0a0f1c 0%, #1a1f2e 100%);
          border-radius: 30px;
          padding: 20px;
          border: 1px solid rgba(37, 211, 102, 0.15);
          backdrop-filter: blur(10px);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          position: relative;
          overflow: hidden;
          animation: glow 3s infinite;
        }
        
        .whatsapp-popup-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, #25d366, #128C7E, transparent);
        }
        
        .whatsapp-popup-card::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 30px;
          padding: 2px;
          background: linear-gradient(135deg, rgba(37, 211, 102, 0.3), rgba(18, 140, 126, 0.3));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        
        .close-button {
          position: absolute;
          top: 15px;
          right: 15px;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: #94a3b8;
          font-size: 20px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s;
          z-index: 10;
        }
        
        .close-button:hover {
          background: rgba(37, 211, 102, 0.15);
          color: #25d366;
          transform: rotate(90deg);
          border-color: #25d366;
        }
        
        .content-wrapper {
          display: flex;
          align-items: center;
          gap: 15px;
        }
        
        /* Mobile layout */
        @media (max-width: 767px) {
          .content-wrapper {
            flex-direction: column;
            text-align: center;
          }
        }
        
        .icon-wrapper {
          width: 60px;
          height: 60px;
          background: linear-gradient(135deg, #25d366, #128C7E);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: float 3s infinite;
          flex-shrink: 0;
          box-shadow: 0 10px 30px -5px rgba(37, 211, 102, 0.5);
        }
        
        @media (min-width: 768px) {
          .icon-wrapper {
            width: 55px;
            height: 55px;
          }
        }
        
        .whatsapp-icon {
          width: 32px;
          height: 32px;
          color: white;
        }
        
        @media (min-width: 768px) {
          .whatsapp-icon {
            width: 30px;
            height: 30px;
          }
        }
        
        .text-wrapper {
          flex: 1;
        }
        
        @media (max-width: 767px) {
          .text-wrapper {
            width: 100%;
          }
        }
        
        .title {
          font-size: 16px;
          font-weight: 700;
          color: white;
          margin-bottom: 4px;
          letter-spacing: -0.02em;
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        
        @media (max-width: 767px) {
          .title {
            justify-content: center;
            font-size: 15px;
          }
        }
        
        .badge {
          background: linear-gradient(135deg, #25d366, #128C7E);
          padding: 2px 8px;
          border-radius: 50px;
          font-size: 10px;
          font-weight: 600;
          color: white;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          animation: pulse 2s infinite;
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }
        
        .subtitle {
          font-size: 12px;
          color: #94a3b8;
          font-weight: 400;
        }
        
        @media (max-width: 767px) {
          .subtitle {
            font-size: 11px;
          }
        }
        
        .join-button {
          background: linear-gradient(135deg, #25d366, #128C7E);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 50px;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.3s;
          white-space: nowrap;
          box-shadow: 0 5px 15px -5px rgba(37, 211, 102, 0.5);
          position: relative;
          overflow: hidden;
          flex-shrink: 0;
        }
        
        @media (max-width: 767px) {
          .join-button {
            width: 100%;
            padding: 12px 20px;
            font-size: 13px;
          }
        }
        
        .join-button::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
          transition: left 0.5s;
        }
        
        .join-button:hover::before {
          left: 100%;
        }
        
        .join-button:hover {
          transform: scale(1.05);
          box-shadow: 0 10px 25px -5px #25d366;
        }
        
        .join-button:active {
          transform: scale(0.95);
        }
        
        /* Progress bar */
        .progress-bar {
          position: absolute;
          bottom: 0;
          left: 0;
          height: 3px;
          background: linear-gradient(90deg, #25d366, #128C7E);
          animation: progress 10s linear forwards;
        }
        
        @keyframes progress {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>

      <div className="whatsapp-popup-container">
        <div className="whatsapp-popup-card">
          <button className="close-button" onClick={handleClose}>×</button>
          
          <div className="content-wrapper">
            <div className="icon-wrapper">
              <svg className="whatsapp-icon" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.077,4.928C17.191,3.041,14.683,2,12.006,2c-5.349,0-9.703,4.352-9.706,9.7c-0.001,1.703,0.444,3.371,1.286,4.846 L2,22l5.386-1.521c1.416,0.79,3.01,1.206,4.618,1.207h0.004c5.347,0,9.702-4.353,9.705-9.701C22,7.333,20.964,4.815,19.077,4.928z M16.661,15.278c-0.212,0.596-1.055,1.089-1.723,1.179c-0.444,0.06-1.002,0.106-2.886-0.622c-2.04-0.789-3.359-2.742-3.461-2.868c-0.102-0.126-0.826-1.099-0.826-2.096c0-0.997,0.521-1.487,0.705-1.69c0.184-0.203,0.402-0.254,0.535-0.254c0.133,0,0.266,0,0.381,0.007c0.122,0.006,0.286-0.046,0.447,0.342c0.167,0.402,0.569,1.389,0.619,1.49c0.05,0.101,0.083,0.22,0.017,0.354c-0.066,0.134-0.099,0.217-0.198,0.334c-0.099,0.117-0.208,0.262-0.298,0.352c-0.099,0.094-0.202,0.195-0.087,0.383c0.115,0.188,0.512,0.846,1.099,1.371c0.754,0.674,1.391,0.883,1.589,0.982c0.198,0.099,0.313,0.082,0.428-0.049c0.115-0.131,0.494-0.577,0.626-0.775c0.132-0.198,0.264-0.165,0.447-0.099c0.183,0.066,1.162,0.548,1.362,0.648c0.2,0.099,0.333,0.149,0.382,0.231C16.856,14.215,16.873,14.682,16.661,15.278z"/>
              </svg>
            </div>
            
            <div className="text-wrapper">
              <div className="title">
                WhatsApp Channel <span className="badge">NEW</span>
              </div>
              <div className="subtitle">Join for updates & offers</div>
            </div>
            
            <button className="join-button" onClick={handleJoin}>
              Join Now ✦
            </button>
          </div>
          
          <div className="progress-bar" />
        </div>
      </div>
    </>
  );
};

export default WhatsAppPopup;
