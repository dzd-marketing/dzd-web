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
const getShortServiceName = (fullTitle: string): string => {
  if (!fullTitle) return 'Service';
  
  
  const purchasedMatch = fullTitle.match(/Purchased\s+(.+?)(\s*\||$)/i);
  
  if (purchasedMatch && purchasedMatch[1]) {
    const serviceName = purchasedMatch[1].trim();
    
    const words = serviceName.split(' ').filter(w => w.length > 0);
    
    if (words.length >= 2) {
      return words.slice(0, 2).join(' ');
    }
    
    return words[0] || serviceName;
  }
  
  return fullTitle.slice(0, 25);
};

const getCurrentUserId = (): string | null => {
  try {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      return userData.uid || userData.id || null;
    }
  } catch (e) {
    return null;
  }
  return null;
};

const LiveNotification: React.FC = () => {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!socket) return;

    socket.on('live_notification', (data: Notification & { userId?: string }) => {
      const currentUserId = getCurrentUserId();
      
      if (data.userId && currentUserId && String(data.userId) === String(currentUserId)) {
        return;
      }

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
        const shortTitle = getShortServiceName(notif.title);
        
        const userNameMatch = notif.title.match(/^(.+?)\s+Purchased/i);
        const userName = userNameMatch ? userNameMatch[1] : notif.userName;

        return (
          <div key={notif.id} className="live-notification-toast">
            {/* Icon */}
            <div className="live-notification-icon-wrapper">
              <div className="live-notification-icon">
                <ShoppingCart size={18} strokeWidth={2.5} />
              </div>
            </div>
            
            <div className="live-notification-content">
              {/* Line 1: User purchased */}
              <p className="live-notification-line1">
                <span className="live-notification-username">{userName}</span>
                <span className="live-notification-action"> purchased</span>
              </p>
              
              {/* Line 2: Service name */}
              <p className="live-notification-service">{shortTitle}</p>
              
              {/* Line 3: Time */}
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
