import React from 'react';
import { OpenChatWidget } from '../src/dzd-widget/widget/OpenChatWidget';
import '@openchatwidget/sdk/styles.css';

export default function DzdSupportWidget({ user }: { user: any }) {
  const [generation, setGeneration] = React.useState(0);
  React.useEffect(() => {
    const reset = () => setGeneration(n => n + 1);
    window.addEventListener('dzd-support-cleared', reset);
    return () => window.removeEventListener('dzd-support-cleared', reset);
  }, []);
  return <OpenChatWidget key={String(user?.uid || 'guest') + ':' + generation} url="/api/chat" supportMode />;
}
