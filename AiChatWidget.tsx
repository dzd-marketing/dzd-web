import React, { useEffect } from 'react';

export default function AIChatWidget() {
  useEffect(() => {
    // Load Tawk.to script
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://embed.tawk.to/69c96fc742ccda1c37ccbb51/1jktdp9gc';
    script.charset = 'UTF-8';
    script.setAttribute('crossorigin', '*');
    
    // Initialize Tawk_API before script loads
    (window as any).Tawk_API = (window as any).Tawk_API || {};
    (window as any).Tawk_LoadStart = new Date();
    
    document.head.appendChild(script);

    // Add CSS to hide specific elements
    const style = document.createElement('style');
    style.textContent = `
      /* Hide the "powered by Tawk.to" section - targets any div with the pattern */
      div[id^="eh8j8pth2j1o"] {
        display: none !important;
      }
      
      /* Hide any element that contains the Tawk.to logo/svg */
      div:has(> a > span > svg[viewBox="0 0 107 15"]) {
        display: none !important;
      }
      
      /* Hide the toolbar menu */
      .tawk-toolbar-menu,
      .tawk-dropdown-menu {
        display: none !important;
      }
      
      /* Hide menu button */
      .tawk-header-text {
        display: none !important;
      }
    `;
    document.head.appendChild(style);

    // Cleanup on unmount
    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
      if (document.head.contains(style)) {
        document.head.removeChild(style);
      }
      // Optional: Hide Tawk.to widget when component unmounts
      if ((window as any).Tawk_API) {
        (window as any).Tawk_API.hideWidget?.();
      }
    };
  }, []);

  // Return null since Tawk.to renders its own widget
  return null;
}
