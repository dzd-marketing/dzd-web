import React, { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { ShoppingCart } from 'lucide-react';
import './LiveNotification.css';

interface Notification {
  id: string;
  type: string;
  title: string;
  message?: string;
  userName: string;
  amount?: number | null;
  currency?: string;
  icon: string;
  color: string;
  timestamp: string;
}

// 🔥 Service name එකේ short version එක ගන්න
const getShortServiceName = (fullTitle: string): string => {
  if (!fullTitle) return 'Service';
  
  // "DzD****ng Purchased TikTok Likes | NON Drop | Instant Start..."
  // Pattern: "USER Purchased SERVICE_NAME | extra stuff"
  
  const purchasedMatch = fullTitle.match(/Purchased\s+(.+?)(\s*\||$)/i);
  
  if (purchasedMatch && purchasedMatch[1]) {
    const serviceName = purchasedMatch[1].trim();
    
    // First 2 words විතරක් ගන්න
    const words = serviceName.split(' ').filter(w => w.length > 0);
    
    if (words.length >= 2) {
      return words.slice(0, 2).join(' ');
    }
    
    return words[0] || serviceName;
  }
  
  // Fallback - first 25 chars
  return fullTitle.slice(0, 25);
};

const LiveNotification: React.FC = () => {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!socket) return;

    socket.on('live_notification', (data: Notification) => {
      setNotifications((prev) => {
        const updated = [...prev, data];
        return updated.slice(-3);
      });

      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== data.id));
      }, 6000);
    });

    return () => {
      socket.off('live_notification');
    };
  }, [socket]);

  return (
    <div className="live-notification-container">
      {notifications.map((notif) => {
        // Short title එක හදන්න
        const shortTitle = getShortServiceName(notif.title);
        
        // "DzD****ng Purchased TikTok Likes" → "DzD****ng" + "TikTok Likes"
        const userNameMatch = notif.title.match(/^(.+?)\s+Purchased/i);
        const userName = userNameMatch ? userNameMatch[1] : notif.userName;

        return (
          <div key={notif.id} className="live-notification-toast">
            {/* Glass Effect Icon */}
            <div className="live-notification-icon-wrapper">
              <div className="live-notification-icon-glow"></div>
              <div className="live-notification-icon">
                <ShoppingCart size={18} strokeWidth={2.5} />
              </div>
            </div>
            
            <div className="live-notification-content">
              <p className="live-notification-title">
                <span className="live-notification-username">{userName}</span>
                <span className="live-notification-action"> purchased </span>
                <span className="live-notification-service">{shortTitle}</span>
              </p>
              <p className="live-notification-time">
                <span className="live-notification-dot"></span>
                just now
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LiveNotification;
