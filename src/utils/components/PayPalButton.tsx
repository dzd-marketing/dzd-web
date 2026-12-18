import React, { useState } from 'react';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { walletRequest } from '../../services/walletClient';

interface Props {
  amount: number;
  onBeforeCreate: () => boolean;
  onSuccess: (details: any) => void;
  onError: (error: unknown) => void;
}

export default function PayPalButton({ amount, onBeforeCreate, onSuccess, onError }: Props) {
  const [loading, setLoading] = useState(false);
  const clientId = import.meta.env.VITE_PAYPAL_CLIENT_ID;
  if (!clientId) return <p>PayPal is not configured.</p>;

  return (
    <PayPalScriptProvider options={{ clientId, currency: 'USD', intent: 'capture' }}>
      <PayPalButtons
        style={{ layout: 'vertical', color: 'blue', shape: 'rect', label: 'pay' }}
        disabled={loading || !Number.isFinite(amount) || amount < 0.01}
        forceReRender={[amount]}
        createOrder={async () => {
          if (!onBeforeCreate()) throw new Error('Please complete the checkout form');
          const order = await walletRequest('paypal-create', { amount });
          if (!order.id) throw new Error('PayPal order creation failed');
          return order.id;
        }}
        onApprove={async data => {
          setLoading(true);
          try {
            const capture = await walletRequest('paypal-capture', { orderId: data.orderID });
            if (capture.paymentRecord?.status !== 'COMPLETED') throw new Error('Payment not confirmed');
            onSuccess(capture);
          } catch (error) { onError(error); }
          finally { setLoading(false); }
        }}
        onError={onError}
      />
    </PayPalScriptProvider>
  );
}
