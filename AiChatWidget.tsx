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

    // Cleanup on unmount
    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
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
