import React, { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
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

      // Auto-remove after 6 seconds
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
      {notifications.map((notif) => (
        <div key={notif.id} className="live-notification-toast">
          <div
            className="live-notification-icon"
            style={{ background: notif.color || '#3b82f6' }}
          >
            <span>{notif.icon || '⚡'}</span>
          </div>
          <div className="live-notification-content">
            <p className="live-notification-title">{notif.title}</p>
            <p className="live-notification-time">
              <span className="live-notification-dot"></span>
              just now
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default LiveNotification;
