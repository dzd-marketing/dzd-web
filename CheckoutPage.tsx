import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { 
  Lock, Shield, CreditCard, CheckCircle, 
  AlertCircle, ArrowLeft, Zap, Wallet, Mail, Phone,
  XCircle, Download, Loader2, RefreshCw,
  Globe, Clock, Smartphone, Laptop,
  Copy, Check, FileText, HelpCircle, Fingerprint,
  Star, Gem, BadgeCheck, Sparkles
} from 'lucide-react';
import { auth } from './firebase';
import { getLkrToUsdRate, convertLkrToUsd } from './src/utils/currency';
import jsPDF from 'jspdf';

const PAYPAL_WORKER_URL = import.meta.env.VITE_PAYPAL_WORKER_URL;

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

// Add PayPal script to head
const addPayPalScript = () => {
  const script = document.createElement('script');
  script.src = "https://www.paypal.com/sdk/js?client-id=BAAncpruP-MJTyRaLnWEt1Wue1cbbL1ZGflCCOHh--m2MYTinQOI0QhpRYuVg_4OqS6cGnPw9pPgfcFbbM&components=hosted-buttons&disable-funding=venmo&currency=USD";
  script.crossOrigin = "anonymous";
  script.async = true;
  document.head.appendChild(script);
  return script;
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
  const [scriptLoaded, setScriptLoaded] = useState(false);

  // Validation errors
  const [errors, setErrors] = useState({
    email: '',
    whatsapp: '',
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

  // Load PayPal script
  useEffect(() => {
    const script = addPayPalScript();
    
    script.onload = () => {
      setScriptLoaded(true);
      
      // Initialize hosted button when DOM is ready
      if (window.paypal) {
        setTimeout(() => {
          try {
            window.paypal.HostedButtons({
              hostedButtonId: "Q9Y32R8SEN34J"
            }).render("#paypal-container-Q9Y32R8SEN34J");
          } catch (err) {
            console.error("Failed to render PayPal button:", err);
          }
        }, 500);
      }
    };

    return () => {
      document.head.removeChild(script);
    };
  }, []);

  // Validate form
  const validateForm = (): boolean => {
    const newErrors = {
      email: '',
      whatsapp: '',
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

    if (!agreeToTerms) {
      newErrors.terms = 'You must agree to the terms';
    }

    setErrors(newErrors);
    return !Object.values(newErrors).some(error => error !== '');
  };

  // Handle payment success (you'll need to implement this based on your webhook)
  const handlePaymentSuccess = async (paymentData: any) => {
    setProcessing(true);
    try {
      // Call your worker to update wallet balance
      const response = await fetch(`${PAYPAL_WORKER_URL}/capture-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.uid || 'guest',
          email,
          whatsapp,
          lkrAmount,
          usdAmount,
          exchangeRate,
          transactionId,
          paymentData
        })
      });

      if (!response.ok) {
        throw new Error('Failed to process payment');
      }

      const captureData = await response.json();

      setPaymentRecord({
        id: captureData.paymentRecord?.id || crypto.randomUUID(),
        userId: currentUser?.uid || 'guest',
        email,
        whatsapp,
        lkrAmount,
        usdAmount,
        exchangeRate,
        transactionId: captureData.transactionId || transactionId,
        orderId: captureData.orderId || 'paypal-order',
        status: 'COMPLETED',
        createdAt: new Date().toISOString(),
        payerName: email
      });

      setSuccess(true);
      
      if (saveInfo) {
        localStorage.setItem('savedEmail', email);
        localStorage.setItem('savedWhatsapp', whatsapp);
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      setError('Payment processed but failed to update wallet. Contact support.');
    } finally {
      setProcessing(false);
    }
  };

  // Fetch exchange rate
  useEffect(() => {
    const fetchExchangeRate = async () => {
      setLoadingRate(true);
      try {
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

    // Header
    pdf.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.rect(0, 0, 210, 40, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.text('DZD-MARKETING', 105, 20, { align: 'center' });
    
    // Receipt Title
    pdf.setTextColor(0, 0, 0);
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

    // Payment
    pdf.setFont('helvetica', 'bold');
    pdf.text('PAYMENT DETAILS', 20, 145);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Transaction ID: ${paymentRecord.transactionId}`, 20, 155);
    pdf.text(`Method: PayPal/ Credit Card`, 20, 162);

    // Amounts
    pdf.text(`LKR: ${paymentRecord.lkrAmount.toFixed(2)}`, 20, 190);
    pdf.text(`USD: $${paymentRecord.usdAmount.toFixed(2)}`, 20, 197);
    pdf.text(`Rate: 1 USD = ${(1/paymentRecord.exchangeRate).toFixed(2)} LKR`, 20, 204);

    // Total
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text(`TOTAL PAID: LKR ${paymentRecord.lkrAmount.toFixed(2)}`, 20, 225);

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
          </div>
          <p className="text-white text-lg font-medium">Fetching latest exchange rates...</p>
        </div>
      </div>
    );
  }

  // Success State
  if (success && paymentRecord) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
        <div className="max-w-2xl mx-auto px-4 py-12">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-green-100 rounded-full mb-4 animate-bounce">
              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Successful! 🎉</h1>
            <p className="text-gray-600">Your wallet has been credited with LKR {paymentRecord.lkrAmount.toFixed(2)}</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-6">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">DZD-MARKETING</h2>
                <div className="bg-white/20 px-3 py-1 rounded-lg">
                  <p className="text-sm font-bold text-white">RCP-{paymentRecord.transactionId.slice(-8)}</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="flex justify-between text-sm text-gray-500 mb-4 pb-4 border-b">
                <span>{new Date(paymentRecord.createdAt).toLocaleDateString()}</span>
                <span>{new Date(paymentRecord.createdAt).toLocaleTimeString()}</span>
              </div>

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
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between py-2">
                  <span className="text-gray-600">Amount in LKR</span>
                  <span className="font-bold text-lg">LKR {paymentRecord.lkrAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-2 border-t">
                  <span className="text-gray-600">Amount in USD</span>
                  <span className="font-semibold">${paymentRecord.usdAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-3 border-t-2 border-dashed">
                  <span className="font-bold text-gray-800">Total Paid</span>
                  <span className="font-bold text-xl text-blue-600">LKR {paymentRecord.lkrAmount.toFixed(2)}</span>
                </div>
              </div>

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
            
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-600" />
              <span className="text-sm text-gray-600 hidden sm:inline">Secure Checkout</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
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

            {/* PayPal Button Section */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-600" />
                Pay with Card or PayPal
              </h2>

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

              {/* PayPal Hosted Button Container */}
              {!agreeToTerms ? (
                <div className="bg-gray-100 rounded-lg p-6 text-center">
                  <p className="text-gray-500">Please agree to the terms to continue</p>
                </div>
              ) : !scriptLoaded ? (
                <div className="bg-gray-100 rounded-lg p-6 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                  <p className="text-gray-600">Loading payment options...</p>
                </div>
              ) : (
                <div id="paypal-container-Q9Y32R8SEN34J" className="min-h-[200px]"></div>
              )}

              {/* Error Message */}
              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Order Summary</h2>
              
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

              <div className="flex justify-between items-center mb-6">
                <span className="font-semibold text-gray-800">Total to Pay</span>
                <span className="text-2xl font-bold text-blue-600">${usdAmount.toFixed(2)}</span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Shield className="w-4 h-4 text-green-600" />
                  <span>256-bit SSL Encryption</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Lock className="w-4 h-4 text-green-600" />
                  <span>PCI-DSS Compliant</span>
                </div>
              </div>

              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 text-center">
                  🔒 Secure payment powered by PayPal
                </p>
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-12 text-center">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} DZD-MARKETING. All rights reserved.
          </p>
        </footer>
      </main>
    </div>
  );
}

// Add TypeScript declaration for window.paypal
declare global {
  interface Window {
    paypal: any;
  }
}
