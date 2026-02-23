import React, { useState, useEffect } from 'react';

interface CookieSettings {
  necessary: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
}

const CookieBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [settings, setSettings] = useState<CookieSettings>({
    necessary: true,
    functional: false,
    analytics: false,
    marketing: false
  });
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    const cookieConsent = localStorage.getItem('cookie_consent');
    if (!cookieConsent) {
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    } else {
      try {
        const savedSettings = JSON.parse(cookieConsent);
        setSettings(savedSettings);
      } catch (e) {
        console.error('Failed to parse cookie settings');
      }
    }
  }, []);

  const handleAcceptAll = () => {
    const allAccepted = {
      necessary: true,
      functional: true,
      analytics: true,
      marketing: true
    };
    setSettings(allAccepted);
    saveSettings(allAccepted);
  };

  const handleSaveSettings = () => {
    saveSettings(settings);
  };

  const saveSettings = (settingsToSave: CookieSettings) => {
    localStorage.setItem('cookie_consent', JSON.stringify(settingsToSave));
    setIsClosing(true);
    
    setTimeout(() => {
      setIsVisible(false);
      setIsClosing(false);
      setShowDetails(false);
    }, 300);
  };

  const handleDecline = () => {
    const minimalSettings = {
      necessary: true,
      functional: false,
      analytics: false,
      marketing: false
    };
    setSettings(minimalSettings);
    saveSettings(minimalSettings);
  };

  const toggleSetting = (key: keyof CookieSettings) => {
    if (key === 'necessary') return;
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  if (!isVisible) return null;

  return (
    <>
      <style>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        
        @keyframes slideDown {
          from {
            transform: translateY(0);
            opacity: 1;
          }
          to {
            transform: translateY(100%);
            opacity: 0;
          }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        .cookie-banner-overlay {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          z-index: 99999;
          animation: ${isClosing ? 'slideDown 0.3s ease forwards' : 'slideUp 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)'};
        }
        
        .cookie-banner-container {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          border-top: 1px solid rgba(0, 0, 0, 0.1);
          box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.1);
          padding: 16px;
          max-height: 90vh;
          overflow-y: auto;
        }
        
        @media (min-width: 768px) {
          .cookie-banner-container {
            padding: 24px 32px;
            max-height: none;
            overflow-y: visible;
          }
        }
        
        .dark .cookie-banner-container {
          background: rgba(10, 15, 28, 0.95);
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.3);
        }
        
        .cookie-content {
          max-width: 1280px;
          margin: 0 auto;
        }
        
        .cookie-main {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        @media (min-width: 768px) {
          .cookie-main {
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
          }
        }
        
        .cookie-text {
          flex: 1;
        }
        
        .cookie-title {
          font-size: 15px;
          font-weight: 700;
          color: #1e293b;
          margin-bottom: 6px;
          display: flex;
          align-items: center;
          gap: 6px;
          letter-spacing: -0.02em;
        }
        
        .dark .cookie-title {
          color: #ffffff;
        }
        
        .cookie-description {
          font-size: 13px;
          color: #64748b;
          line-height: 1.5;
        }
        
        @media (min-width: 768px) {
          .cookie-description {
            font-size: 14px;
          }
        }
        
        .dark .cookie-description {
          color: #94a3b8;
        }
        
        .cookie-link {
          color: #2563eb;
          text-decoration: none;
          font-weight: 500;
          border-bottom: 1px dotted #2563eb;
          cursor: pointer;
          display: inline-block;
        }
        
        .cookie-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
          width: 100%;
        }
        
        @media (min-width: 480px) {
          .cookie-actions {
            width: auto;
            flex-wrap: nowrap;
          }
        }
        
        .cookie-btn {
          padding: 10px 16px;
          border-radius: 50px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          border: none;
          white-space: nowrap;
          flex: 1;
        }
        
        @media (min-width: 480px) {
          .cookie-btn {
            flex: 0 1 auto;
            padding: 10px 20px;
          }
        }
        
        @media (min-width: 768px) {
          .cookie-btn {
            padding: 12px 24px;
            font-size: 14px;
          }
        }
        
        .cookie-btn-primary {
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: white;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
        }
        
        .cookie-btn-primary:active {
          transform: scale(0.98);
        }
        
        .cookie-btn-secondary {
          background: transparent;
          color: #64748b;
          border: 1px solid #cbd5e1;
        }
        
        .dark .cookie-btn-secondary {
          color: #94a3b8;
          border-color: #334155;
        }
        
        .cookie-btn-secondary:active {
          background: #f1f5f9;
        }
        
        .dark .cookie-btn-secondary:active {
          background: #1e293b;
        }
        
        .cookie-btn-text {
          background: transparent;
          color: #64748b;
        }
        
        .dark .cookie-btn-text {
          color: #94a3b8;
        }
        
        .cookie-btn-text:active {
          background: rgba(37, 99, 235, 0.1);
          color: #2563eb;
        }
        
        /* Details Panel - Mobile Optimized */
        .cookie-details-panel {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          animation: fadeIn 0.3s ease;
        }
        
        .dark .cookie-details-panel {
          border-top-color: #1e293b;
        }
        
        .cookie-settings-grid {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin: 16px 0;
        }
        
        @media (min-width: 640px) {
          .cookie-settings-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 16px;
          }
        }
        
        @media (min-width: 1024px) {
          .cookie-settings-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }
        
        .cookie-setting-card {
          background: #f8fafc;
          border-radius: 14px;
          padding: 14px;
          border: 1px solid #e2e8f0;
          display: flex;
          flex-direction: column;
        }
        
        @media (min-width: 640px) {
          .cookie-setting-card {
            padding: 16px;
          }
        }
        
        .dark .cookie-setting-card {
          background: #0f172a;
          border-color: #1e293b;
        }
        
        .cookie-setting-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        
        .cookie-setting-name {
          font-size: 14px;
          font-weight: 600;
          color: #1e293b;
        }
        
        @media (min-width: 640px) {
          .cookie-setting-name {
            font-size: 15px;
          }
        }
        
        .dark .cookie-setting-name {
          color: #ffffff;
        }
        
        .cookie-setting-badge {
          font-size: 9px;
          font-weight: 600;
          padding: 3px 6px;
          border-radius: 50px;
          background: #e2e8f0;
          color: #475569;
          white-space: nowrap;
        }
        
        @media (min-width: 640px) {
          .cookie-setting-badge {
            font-size: 10px;
            padding: 4px 8px;
          }
        }
        
        .cookie-setting-badge.required {
          background: #2563eb;
          color: white;
        }
        
        .cookie-setting-description {
          font-size: 11px;
          color: #64748b;
          line-height: 1.4;
          margin-bottom: 12px;
          flex: 1;
        }
        
        @media (min-width: 640px) {
          .cookie-setting-description {
            font-size: 12px;
          }
        }
        
        .dark .cookie-setting-description {
          color: #94a3b8;
        }
        
        /* Toggle Switch - Smaller on mobile */
        .cookie-toggle {
          position: relative;
          display: inline-block;
          width: 40px;
          height: 22px;
          align-self: flex-start;
        }
        
        @media (min-width: 640px) {
          .cookie-toggle {
            width: 44px;
            height: 24px;
          }
        }
        
        .cookie-toggle input {
          opacity: 0;
          width: 0;
          height: 0;
        }
        
        .toggle-slider {
          position: absolute;
          cursor: pointer;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: #cbd5e1;
          transition: .3s;
          border-radius: 34px;
        }
        
        .dark .toggle-slider {
          background-color: #334155;
        }
        
        .toggle-slider:before {
          position: absolute;
          content: "";
          height: 18px;
          width: 18px;
          left: 2px;
          bottom: 2px;
          background-color: white;
          transition: .3s;
          border-radius: 50%;
        }
        
        @media (min-width: 640px) {
          .toggle-slider:before {
            height: 20px;
            width: 20px;
          }
        }
        
        input:checked + .toggle-slider {
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
        }
        
        input:checked + .toggle-slider:before {
          transform: translateX(18px);
        }
        
        @media (min-width: 640px) {
          input:checked + .toggle-slider:before {
            transform: translateX(20px);
          }
        }
        
        input:disabled + .toggle-slider {
          opacity: 0.5;
          cursor: not-allowed;
        }
        
        /* Footer Actions - Mobile Optimized */
        .cookie-footer-actions {
          display: flex;
          flex-direction: column-reverse;
          gap: 8px;
          margin-top: 20px;
        }
        
        @media (min-width: 480px) {
          .cookie-footer-actions {
            flex-direction: row;
            justify-content: flex-end;
            gap: 12px;
          }
        }
        
        .cookie-footer-actions .cookie-btn {
          width: 100%;
          padding: 14px 16px;
        }
        
        @media (min-width: 480px) {
          .cookie-footer-actions .cookie-btn {
            width: auto;
            padding: 12px 24px;
          }
        }
      `}</style>

      <div className="cookie-banner-overlay">
        <div className="cookie-banner-container">
          <div className="cookie-content">
            <div className="cookie-main">
              <div className="cookie-text">
                <div className="cookie-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="8" cy="8" r="1" fill="currentColor" />
                    <circle cx="16" cy="9" r="1" fill="currentColor" />
                    <circle cx="9" cy="16" r="1" fill="currentColor" />
                  </svg>
                  Cookie Consent
                </div>
                <p className="cookie-description">
                  We use cookies to enhance your experience.{' '}
                  <span onClick={() => setShowDetails(!showDetails)} className="cookie-link">
                    {showDetails ? 'Hide settings' : 'Customize settings'}
                  </span>
                </p>
              </div>
              
              <div className="cookie-actions">
                <button onClick={handleDecline} className="cookie-btn cookie-btn-text">
                  Decline
                </button>
                <button onClick={handleSaveSettings} className="cookie-btn cookie-btn-secondary">
                  Settings
                </button>
                <button onClick={handleAcceptAll} className="cookie-btn cookie-btn-primary">
                  Accept All
                </button>
              </div>
            </div>

            {showDetails && (
              <div className="cookie-details-panel">
                <div className="cookie-settings-grid">
                  {/* Necessary Cookies */}
                  <div className="cookie-setting-card">
                    <div className="cookie-setting-header">
                      <span className="cookie-setting-name">Necessary</span>
                      <span className="cookie-setting-badge required">Required</span>
                    </div>
                    <p className="cookie-setting-description">
                      Essential for website functionality.
                    </p>
                    <label className="cookie-toggle">
                      <input type="checkbox" checked={settings.necessary} disabled />
                      <span className="toggle-slider"></span>
                    </label>
                  </div>

                  {/* Functional Cookies */}
                  <div className="cookie-setting-card">
                    <div className="cookie-setting-header">
                      <span className="cookie-setting-name">Functional</span>
                      <span className="cookie-setting-badge">Optional</span>
                    </div>
                    <p className="cookie-setting-description">
                      Enhanced features like chat support.
                    </p>
                    <label className="cookie-toggle">
                      <input 
                        type="checkbox" 
                        checked={settings.functional}
                        onChange={() => toggleSetting('functional')}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                  </div>

                  {/* Analytics Cookies */}
                  <div className="cookie-setting-card">
                    <div className="cookie-setting-header">
                      <span className="cookie-setting-name">Analytics</span>
                      <span className="cookie-setting-badge">Optional</span>
                    </div>
                    <p className="cookie-setting-description">
                      Anonymous usage data to improve site.
                    </p>
                    <label className="cookie-toggle">
                      <input 
                        type="checkbox" 
                        checked={settings.analytics}
                        onChange={() => toggleSetting('analytics')}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                  </div>

                  {/* Marketing Cookies */}
                  <div className="cookie-setting-card">
                    <div className="cookie-setting-header">
                      <span className="cookie-setting-name">Marketing</span>
                      <span className="cookie-setting-badge">Optional</span>
                    </div>
                    <p className="cookie-setting-description">
                      Targeted advertising and campaigns.
                    </p>
                    <label className="cookie-toggle">
                      <input 
                        type="checkbox" 
                        checked={settings.marketing}
                        onChange={() => toggleSetting('marketing')}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                  </div>
                </div>

                <div className="cookie-footer-actions">
                  <button onClick={handleDecline} className="cookie-btn cookie-btn-text">
                    Decline All
                  </button>
                  <button onClick={() => setShowDetails(false)} className="cookie-btn cookie-btn-secondary">
                    Cancel
                  </button>
                  <button onClick={handleSaveSettings} className="cookie-btn cookie-btn-primary">
                    Save Preferences
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default CookieBanner;
