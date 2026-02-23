import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { 
  Lock, Shield, CreditCard, DollarSign, CheckCircle, 
  AlertCircle, ArrowLeft, Zap, Wallet, Mail, Phone,
  XCircle, Download, Loader2, Receipt, RefreshCw,
  Globe, Clock, ChevronRight, Smartphone, Laptop,
  Copy, Check, FileText, Printer, Share2, Home,
  Info, FileText as TermsIcon, Mail as ContactIcon,
  HelpCircle, TrendingUp, Fingerprint, Award,
  Star, Gem, BadgeCheck, Sparkles, Moon, Sun
} from 'lucide-react';
import { auth } from './firebase';
import {
  PayPalScriptProvider,
  PayPalHostedFieldsProvider,
  PayPalHostedField,
  usePayPalHostedFields
} from '@paypal/react-paypal-js';
import { getLkrToUsdRate, convertLkrToUsd } from './src/utils/currency';
import jsPDF from 'jspdf';

const PAYPAL_WORKER_URL = import.meta.env.VITE_PAYPAL_WORKER_URL;
const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID;

interface CheckoutState {
  lkrAmount: number;
  returnUrl?: string;
}

interface PaymentRecord {
  id: string;
  userId: string;
  email: string;
  whatsapp: string;
  lkrAmount: number;
  usdAmount: number;
  exchangeRate: number;
  transactionId: string;
  orderId: string;
  status: string;
  createdAt: string;
  payerName?: string;
}

// Submit Button Component using the hook
const SubmitPayment = ({ processing, disabled }: { processing: boolean; disabled: boolean }) => {
  const hostedFields = usePayPalHostedFields();

  const handleClick = async () => {
    if (!hostedFields || typeof hostedFields.submit !== "function") {
      console.error("Hosted fields not ready");
      return;
    }
    
    const cardholderName = (document.getElementById('cardholder-name') as HTMLInputElement)?.value;
    
    if (!cardholderName) {
      alert('Please enter cardholder name');
      return;
    }
    
    try {
      await hostedFields.submit({
        cardholderName: cardholderName
      });
    } catch (err) {
      console.error("Submit error:", err);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={processing || disabled}
      className="w-full bg-gradient-to-r from-orange-500 to-blue-600 text-white py-4 rounded-xl font-semibold hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-6 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
    >
      {processing ? (
        <span className="flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          Processing Payment...
        </span>
      ) : (
        <span className="flex items-center justify-center gap-2">
          <Lock className="w-5 h-5" />
          Pay with Credit / Debit Card
        </span>
      )}
    </button>
  );
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const state = location.state as CheckoutState;

  // Transaction ID from URL or generate new
  const [transactionId, setTransactionId] = useState(params.transactionId || '');

  // Form state
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [saveInfo, setSaveInfo] = useState(false);

  // Payment state
  const [lkrAmount] = useState(state?.lkrAmount || 100);
  const [usdAmount, setUsdAmount] = useState<number>(0);
  const [exchangeRate, setExchangeRate] = useState<number>(0);
  const [loadingRate, setLoadingRate] = useState(true);
  
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [paymentRecord, setPaymentRecord] = useState<PaymentRecord | null>(null);
  const [copied, setCopied] = useState(false);

  // Validation errors
  const [errors, setErrors] = useState({
    email: '',
    whatsapp: '',
    cardholderName: '',
    terms: ''
  });

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Protect route
  useEffect(() => {
    if (!state?.lkrAmount && !location.state) {
      navigate('/dashboard/wallet', { replace: true });
      return;
    }
  }, [state, location.state, navigate]);

  // Generate transaction ID
  useEffect(() => {
    if (!transactionId && state?.lkrAmount) {
      const newTransactionId = `FT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      setTransactionId(newTransactionId);
      navigate(`/dashboard/checkout/${newTransactionId}`, { 
        replace: true,
        state: { lkrAmount: state.lkrAmount }
      });
    }
  }, [state?.lkrAmount, transactionId, navigate]);

  // Load user data
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setCurrentUser(user);
        setEmail(user.email || '');
      }
    });
    return () => unsubscribe();
  }, []);

  // PayPal options - FIXED: Removed vault: false which was causing issues
  const paypalOptions = {
    clientId: PAYPAL_CLIENT_ID,
    currency: 'USD',
    intent: 'capture',
    components: 'hosted-fields',
    'enable-funding': 'card',
    'disable-funding': 'credit,bancontact,eps,giropay,ideal,mybank,p24,sepa,sofort,venmo'
  };

  // Validate form
  const validateForm = (): boolean => {
    const newErrors = {
      email: '',
      whatsapp: '',
      cardholderName: '',
      terms: ''
    };

    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Invalid email format';
    }

    if (!whatsapp) {
      newErrors.whatsapp = 'WhatsApp number is required';
    } else {
      const cleaned = whatsapp.replace(/\D/g, '');
      if (!/^(?:94|0)?7[0-9]{8}$/.test(cleaned)) {
        newErrors.whatsapp = 'Enter a valid Sri Lanka WhatsApp number (077XXXXXXX)';
      }
    }

    if (!cardholderName) {
      newErrors.cardholderName = 'Cardholder name is required';
    } else if (cardholderName.length < 3) {
      newErrors.cardholderName = 'Enter full name as on card';
    }

    if (!agreeToTerms) {
      newErrors.terms = 'You must agree to the terms';
    }

    setErrors(newErrors);
    return !Object.values(newErrors).some(error => error !== '');
  };

  // Create order for card payment
  const createCardOrder = async (): Promise<string> => {
    if (!validateForm()) {
      throw new Error('Please fix form errors');
    }

    try {
      setProcessing(true);
      console.log('Creating card order with amount:', usdAmount?.toFixed(2));
      
      const response = await fetch(`${PAYPAL_WORKER_URL}/create-card-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: usdAmount?.toFixed(2) || '0.00',
          userId: currentUser?.uid || 'guest',
          email,
          whatsapp,
          lkrAmount,
          exchangeRate,
          transactionId,
          cardholderName
        })
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Order creation failed:', error);
        throw new Error(`Failed to create order: ${error}`);
      }

      const order = await response.json();
      console.log('Order created:', order.id);
      return order.id;
    } catch (error) {
      console.error('Order creation error:', error);
      setError('Failed to initialize payment. Please try again.');
      setProcessing(false);
      throw error;
    }
  };

  // Handle successful card payment
  const onCardApprove = async (data: any) => {
    setError('');

    try {
      console.log('Approving card payment for order:', data.orderId);
      
      const response = await fetch(`${PAYPAL_WORKER_URL}/capture-card-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: data.orderId,
          userId: currentUser?.uid || 'guest',
          email,
          whatsapp,
          lkrAmount,
          usdAmount: usdAmount?.toFixed(2) || '0.00',
          exchangeRate,
          transactionId,
          cardholderName
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Capture failed: ${error}`);
      }

      const captureData = await response.json();

      if (captureData.status === 'COMPLETED') {
        setPaymentRecord({
          id: captureData.paymentRecord?.id || crypto.randomUUID(),
          userId: currentUser?.uid || 'guest',
          email,
          whatsapp,
          lkrAmount,
          usdAmount,
          exchangeRate,
          transactionId: captureData.id,
          orderId: data.orderId,
          status: captureData.status,
          createdAt: new Date().toISOString(),
          payerName: cardholderName || 'Customer'
        });

        setSuccess(true);
        
        // Save info to localStorage if checked
        if (saveInfo) {
          localStorage.setItem('savedEmail', email);
          localStorage.setItem('savedWhatsapp', whatsapp);
        }
      }
    } catch (error) {
      console.error('Payment capture error:', error);
      setError('Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  // Fetch exchange rate
  useEffect(() => {
    const fetchExchangeRate = async () => {
      setLoadingRate(true);
      try {
        console.log('Fetching exchange rate...');
        const rate = await getLkrToUsdRate();
        
        if (rate && typeof rate === 'number' && !isNaN(rate) && rate > 0) {
          setExchangeRate(rate);
          const convertedUsd = convertLkrToUsd(lkrAmount, rate);
          setUsdAmount(convertedUsd);
        } else {
          throw new Error(`Invalid rate received: ${rate}`);
        }
      } catch (error) {
        console.error('Failed to fetch exchange rate:', error);
        const fallbackRate = 0.003225;
        setExchangeRate(fallbackRate);
        setUsdAmount(lkrAmount * fallbackRate);
      } finally {
        setLoadingRate(false);
      }
    };

    fetchExchangeRate();
  }, [lkrAmount]);

  // Refresh exchange rate
  const handleRefreshRate = async () => {
    setLoadingRate(true);
    try {
      const rate = await getLkrToUsdRate();
      if (rate && typeof rate === 'number' && !isNaN(rate) && rate > 0) {
        setExchangeRate(rate);
        setUsdAmount(convertLkrToUsd(lkrAmount, rate));
      }
    } catch (error) {
      console.error('Failed to refresh rate:', error);
    } finally {
      setLoadingRate(false);
    }
  };

  // Load saved info
  useEffect(() => {
    const savedEmail = localStorage.getItem('savedEmail');
    const savedWhatsapp = localStorage.getItem('savedWhatsapp');
    if (savedEmail) setEmail(savedEmail);
    if (savedWhatsapp) setWhatsapp(savedWhatsapp);
  }, []);

  // Generate PDF Receipt
  const generatePDFReceipt = () => {
    if (!paymentRecord) return;

    const pdf = new jsPDF();
    const primaryColor = [37, 99, 235];
    const secondaryColor = [15, 23, 42];

    // Header
    pdf.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.rect(0, 0, 210, 40, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.text('DZD-MARKETING', 105, 20, { align: 'center' });
    
    // Receipt Title
    pdf.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    pdf.setFontSize(18);
    pdf.text('PAYMENT RECEIPT', 105, 55, { align: 'center' });

    // Details
    pdf.setFontSize(10);
    pdf.text(`Receipt: RCP-${paymentRecord.transactionId.slice(-8)}`, 20, 75);
    pdf.text(`Date: ${new Date(paymentRecord.createdAt).toLocaleDateString()}`, 20, 82);
    pdf.text(`Time: ${new Date(paymentRecord.createdAt).toLocaleTimeString()}`, 20, 89);

    // Customer
    pdf.setFont('helvetica', 'bold');
    pdf.text('CUSTOMER DETAILS', 20, 105);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Email: ${paymentRecord.email}`, 20, 115);
    pdf.text(`WhatsApp: ${paymentRecord.whatsapp}`, 20, 122);
    pdf.text(`Cardholder: ${paymentRecord.payerName || 'N/A'}`, 20, 129);

    // Payment
    pdf.setFont('helvetica', 'bold');
    pdf.text('PAYMENT DETAILS', 20, 145);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Transaction ID: ${paymentRecord.transactionId}`, 20, 155);
    pdf.text(`Method: Credit/Debit Card`, 20, 162);

    // Amounts
    pdf.setFont('helvetica', 'bold');
    pdf.text('AMOUNT', 20, 180);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`LKR: ${paymentRecord.lkrAmount.toFixed(2)}`, 20, 190);
    pdf.text(`USD: $${paymentRecord.usdAmount.toFixed(2)}`, 20, 197);
    pdf.text(`Rate: 1 USD = ${(1/paymentRecord.exchangeRate).toFixed(2)} LKR`, 20, 204);

    // Total
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text(`TOTAL PAID: LKR ${paymentRecord.lkrAmount.toFixed(2)}`, 20, 225);

    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(100);
    pdf.text('Thank you for your business!', 105, 270, { align: 'center' });
    pdf.text('This is an electronically generated receipt.', 105, 277, { align: 'center' });

    pdf.save(`DZD-Receipt-${paymentRecord.transactionId.slice(0, 8)}.pdf`);
  };

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Loading state
  if (loadingRate || !exchangeRate || exchangeRate === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <div className="w-20 h-20 border-4 border-orange-500 border-b-transparent rounded-full animate-spin mx-auto mb-4 absolute top-0 left-1/2 transform -translate-x-1/2 opacity-50"></div>
          </div>
          <p className="text-white text-lg font-medium">Fetching latest exchange rates...</p>
          <p className="text-gray-400 text-sm mt-2">Please wait a moment</p>
        </div>
      </div>
    );
  }

  // Success State
  if (success && paymentRecord) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
        <div className="max-w-2xl mx-auto px-4 py-12">
          {/* Success Animation */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-green-100 rounded-full mb-4 animate-bounce">
              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Successful! 🎉</h1>
            <p className="text-gray-600">Your wallet has been credited with LKR {paymentRecord.lkrAmount.toFixed(2)}</p>
            <div className="inline-block bg-green-100 px-4 py-2 rounded-full mt-4">
              <span className="text-green-700 font-medium">Transaction Confirmed</span>
            </div>
          </div>

          {/* Receipt Card */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-6">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">DZD-MARKETING</h2>
                <div className="bg-white/20 px-3 py-1 rounded-lg">
                  <p className="text-xs text-blue-100">Receipt</p>
                  <p className="text-sm font-bold text-white">RCP-{paymentRecord.transactionId.slice(-8)}</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              {/* Date */}
              <div className="flex justify-between text-sm text-gray-500 mb-4 pb-4 border-b">
                <span>{new Date(paymentRecord.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}</span>
                <span>{new Date(paymentRecord.createdAt).toLocaleTimeString()}</span>
              </div>

              {/* Customer Info */}
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-xs font-semibold text-blue-600 uppercase mb-3">Customer Information</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{paymentRecord.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{paymentRecord.whatsapp}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{paymentRecord.payerName}</span>
                  </div>
                </div>
              </div>

              {/* Payment Summary */}
              <div className="space-y-3">
                <div className="flex justify-between py-2">
                  <span className="text-gray-600">Amount in LKR</span>
                  <span className="font-bold text-lg">LKR {paymentRecord.lkrAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-2 border-t">
                  <span className="text-gray-600">Amount in USD</span>
                  <span className="font-semibold">${paymentRecord.usdAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-2 border-t">
                  <span className="text-gray-600">Exchange Rate</span>
                  <span className="text-sm bg-blue-50 text-blue-600 px-2 py-1 rounded">
                    1 USD = {(1/paymentRecord.exchangeRate).toFixed(2)} LKR
                  </span>
                </div>
                <div className="flex justify-between py-3 border-t-2 border-dashed">
                  <span className="font-bold text-gray-800">Total Paid</span>
                  <span className="font-bold text-xl text-blue-600">LKR {paymentRecord.lkrAmount.toFixed(2)}</span>
                </div>
              </div>

              {/* Transaction ID */}
              <div className="mt-4 p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                <code className="text-xs text-gray-600">ID: {paymentRecord.transactionId}</code>
                <button
                  onClick={() => copyToClipboard(paymentRecord.transactionId)}
                  className="p-1 hover:bg-gray-200 rounded transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-gray-400" />}
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={generatePDFReceipt}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Receipt
            </button>
            <button
              onClick={() => navigate('/dashboard/wallet')}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              <Wallet className="w-4 h-4" />
              Go to Wallet
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Checkout Page
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <h1 className="text-xl font-bold bg-gradient-to-r from-orange-500 to-blue-600 bg-clip-text text-transparent">
                DZD MARKETING
              </h1>
            </div>
            
            {/* Trust Badge */}
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-600" />
              <span className="text-sm text-gray-600 hidden sm:inline">Secure Checkout</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between max-w-md mx-auto">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm">1</div>
              <span className="ml-2 text-sm font-medium text-gray-900">Details</span>
            </div>
            <div className="w-12 h-0.5 bg-gray-300"></div>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 font-bold text-sm">2</div>
              <span className="ml-2 text-sm font-medium text-gray-500">Payment</span>
            </div>
            <div className="w-12 h-0.5 bg-gray-300"></div>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 font-bold text-sm">3</div>
              <span className="ml-2 text-sm font-medium text-gray-500">Confirm</span>
            </div>
          </div>
        </div>

        {/* Transaction ID */}
        <div className="text-center mb-6">
          <p className="text-xs text-gray-500">
            Transaction ID: <span className="font-mono font-medium text-gray-700">{transactionId}</span>
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Payment Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Amount Card */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Payment Amount</h2>
                <button
                  onClick={handleRefreshRate}
                  disabled={loadingRate}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <RefreshCw className={`w-4 h-4 text-gray-500 ${loadingRate ? 'animate-spin' : ''}`} />
                </button>
              </div>
              
              <div className="flex items-end gap-3 mb-4">
                <span className="text-4xl font-bold text-gray-900">${usdAmount.toFixed(2)}</span>
                <span className="text-gray-500 mb-1">USD</span>
              </div>
              
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Amount in LKR:</span>
                  <span className="text-lg font-semibold text-blue-700">LKR {lkrAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center mt-2 text-sm">
                  <span className="text-gray-500">Exchange Rate:</span>
                  <span className="text-gray-700">1 USD = {(1/exchangeRate).toFixed(2)} LKR</span>
                </div>
                <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Live rate updated {new Date().toLocaleTimeString()}
                </p>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Contact Information</h2>
              
              {/* Email */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.email ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.email}
                  </p>
                )}
              </div>

              {/* WhatsApp */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  WhatsApp Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="077 XXX XXXX"
                    className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.whatsapp ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                </div>
                {errors.whatsapp && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.whatsapp}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                  <Smartphone className="w-3 h-3" />
                  Sri Lanka format: 077 123 4567
                </p>
              </div>
            </div>

            {/* Card Payment Section */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-600" />
                Card Details
              </h2>

              <PayPalScriptProvider options={paypalOptions}>
                <PayPalHostedFieldsProvider
                  createOrder={createCardOrder}
                  onApprove={onCardApprove}
                  onError={(err) => {
                    console.error('Payment error:', err);
                    setError('Payment failed. Please check your card details.');
                    setProcessing(false);
                  }}
                >
                  {/* Cardholder Name */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cardholder Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="cardholder-name"
                      type="text"
                      value={cardholderName}
                      onChange={(e) => setCardholderName(e.target.value)}
                      placeholder="Name as shown on card"
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.cardholderName ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {errors.cardholderName && (
                      <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.cardholderName}
                      </p>
                    )}
                  </div>

                  {/* Card Number - FIXED: Using PayPalHostedField component */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Card Number <span className="text-red-500">*</span>
                    </label>
                    <PayPalHostedField
                      id="card-number"
                      hostedFieldType="number"
                      options={{
                        selector: '#card-number',
                        placeholder: '4111 1111 1111 1111',
                        style: {
                          'input': {
                            'color': '#000',
                            'font-family': 'system-ui, -apple-system, sans-serif',
                            'font-size': '16px',
                            'padding': '12px',
                            'width': '100%',
                            'border': '1px solid #d1d5db',
                            'border-radius': '8px',
                            'background': '#fff'
                          },
                          'input:focus': {
                            'outline': 'none',
                            'border-color': '#3b82f6',
                            'box-shadow': '0 0 0 2px rgba(59,130,246,0.2)'
                          },
                          'input.invalid': {
                            'border-color': '#ef4444'
                          }
                        }
                      }}
                    />
                  </div>

                  {/* Expiry and CVV - FIXED: Using PayPalHostedField components */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Expiry Date <span className="text-red-500">*</span>
                      </label>
                      <PayPalHostedField
                        id="expiration-date"
                        hostedFieldType="expirationDate"
                        options={{
                          selector: '#expiration-date',
                          placeholder: 'MM/YY',
                          style: {
                            'input': {
                              'color': '#000',
                              'font-family': 'system-ui, -apple-system, sans-serif',
                              'font-size': '16px',
                              'padding': '12px',
                              'width': '100%',
                              'border': '1px solid #d1d5db',
                              'border-radius': '8px',
                              'background': '#fff'
                            },
                            'input:focus': {
                              'outline': 'none',
                              'border-color': '#3b82f6',
                              'box-shadow': '0 0 0 2px rgba(59,130,246,0.2)'
                            },
                            'input.invalid': {
                              'border-color': '#ef4444'
                            }
                          }
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        CVV <span className="text-red-500">*</span>
                      </label>
                      <PayPalHostedField
                        id="cvv"
                        hostedFieldType="cvv"
                        options={{
                          selector: '#cvv',
                          placeholder: '123',
                          style: {
                            'input': {
                              'color': '#000',
                              'font-family': 'system-ui, -apple-system, sans-serif',
                              'font-size': '16px',
                              'padding': '12px',
                              'width': '100%',
                              'border': '1px solid #d1d5db',
                              'border-radius': '8px',
                              'background': '#fff'
                            },
                            'input:focus': {
                              'outline': 'none',
                              'border-color': '#3b82f6',
                              'box-shadow': '0 0 0 2px rgba(59,130,246,0.2)'
                            },
                            'input.invalid': {
                              'border-color': '#ef4444'
                            }
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Accepted Cards */}
                  <div className="flex items-center gap-2 mb-4">
                    <img src="https://raw.githubusercontent.com/danielmonettelli/paypal-card-fields/master/src/assets/visa.png" alt="Visa" className="h-6" />
                    <img src="https://raw.githubusercontent.com/danielmonettelli/paypal-card-fields/master/src/assets/mastercard.png" alt="Mastercard" className="h-6" />
                    <img src="https://raw.githubusercontent.com/danielmonettelli/paypal-card-fields/master/src/assets/amex.png" alt="Amex" className="h-6" />
                    <img src="https://raw.githubusercontent.com/danielmonettelli/paypal-card-fields/master/src/assets/discover.png" alt="Discover" className="h-6" />
                  </div>

                  {/* Terms Checkbox */}
                  <div className="mb-4">
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={agreeToTerms}
                        onChange={(e) => setAgreeToTerms(e.target.checked)}
                        className="mt-1"
                      />
                      <span className="text-sm text-gray-600">
                        I agree to the <a href="#" className="text-blue-600 hover:underline">Terms of Service</a> and <a href="#" className="text-blue-600 hover:underline">Privacy Policy</a>
                      </span>
                    </label>
                    {errors.terms && (
                      <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.terms}
                      </p>
                    )}
                  </div>

                  {/* Save Info Checkbox */}
                  <div className="mb-6">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={saveInfo}
                        onChange={(e) => setSaveInfo(e.target.checked)}
                      />
                      <span className="text-sm text-gray-600">Save my info for faster checkout next time</span>
                    </label>
                  </div>

                  {/* Submit Button */}
                  <SubmitPayment processing={processing} disabled={!agreeToTerms} />
                </PayPalHostedFieldsProvider>
              </PayPalScriptProvider>

              {/* Error Message */}
              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Processing State */}
              {processing && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-blue-700">Processing your payment...</p>
                      <p className="text-xs text-blue-600 mt-1">Please don't close this window</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Order Summary</h2>
              
              {/* Summary Items */}
              <div className="space-y-3 mb-4 pb-4 border-b">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Amount (LKR)</span>
                  <span className="font-medium">LKR {lkrAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Amount (USD)</span>
                  <span className="font-medium">${usdAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Exchange Rate</span>
                  <span className="text-blue-600 font-medium">1 USD = {(1/exchangeRate).toFixed(2)} LKR</span>
                </div>
              </div>

              {/* Total */}
              <div className="flex justify-between items-center mb-6">
                <span className="font-semibold text-gray-800">Total to Pay</span>
                <span className="text-2xl font-bold text-blue-600">${usdAmount.toFixed(2)}</span>
              </div>

              {/* Security Badges */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Shield className="w-4 h-4 text-green-600" />
                  <span>256-bit SSL Encryption</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Lock className="w-4 h-4 text-green-600" />
                  <span>PCI-DSS Compliant</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Fingerprint className="w-4 h-4 text-green-600" />
                  <span>Secure Transaction</span>
                </div>
              </div>

              {/* Trust Badge */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 text-center">
                  🔒 Your payment information is encrypted and secure. We never store your full card details.
                </p>
              </div>

              {/* Need Help */}
              <div className="mt-4 text-center">
                <button className="text-sm text-blue-600 hover:underline flex items-center justify-center gap-1 mx-auto">
                  <HelpCircle className="w-4 h-4" />
                  Need help? Contact Support
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} DZD-MARKETING. All rights reserved.
          </p>
          <div className="flex justify-center gap-4 mt-2 text-xs text-gray-400">
            <a href="#" className="hover:text-gray-600">Privacy</a>
            <a href="#" className="hover:text-gray-600">Terms</a>
            <a href="#" className="hover:text-gray-600">Refunds</a>
            <a href="#" className="hover:text-gray-600">Contact</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
