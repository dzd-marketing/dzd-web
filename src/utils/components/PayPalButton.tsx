import React, { useState } from 'react';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';

interface PayPalButtonProps {
  amount: number;
  userId: string;
  onSuccess: (details: any) => void;
  onError: (error: any) => void;
}

const PayPalButton: React.FC<PayPalButtonProps> = ({ amount, userId, onSuccess, onError }) => {
  const [loading, setLoading] = useState(false);

  const paypalOptions = {
    clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || 'sb',
    currency: 'USD',
    intent: 'capture',
    'disable-funding': 'credit,card'
  };

  const createOrder = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/create-paypal-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, userId })
      });
      
      const order = await response.json();
      return order.id;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  };

  const onApprove = async (data: any) => {
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/capture-paypal-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: data.orderID, userId })
      });
      
      const captureData = await response.json();
      onSuccess(captureData);
    } catch (error) {
      onError(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PayPalScriptProvider options={paypalOptions}>
      <PayPalButtons
        style={{ layout: 'vertical', color: 'blue', shape: 'pill', label: 'pay' }}
        createOrder={createOrder}
        onApprove={onApprove}
        onError={onError}
        disabled={loading || amount < 1}
        forceReRender={[amount]}
      />
    </PayPalScriptProvider>
  );
};

export default PayPalButton;