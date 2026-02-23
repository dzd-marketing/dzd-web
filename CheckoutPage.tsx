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
  Star, Gem, BadgeCheck, Sparkles
} from 'lucide-react';
import { auth } from './firebase';
import { 
  PayPalScriptProvider, 
  PayPalCardFieldsProvider, 
  PayPalCardFieldsForm 
} from '@paypal/react-paypal-js';
import { getLkrToUsdRate, convertLkrToUsd, convertUsdToLkr, formatCurrency } from './src/utils/currency';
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

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const state = location.state as CheckoutState;

  // Transaction ID from URL or generate new
  const [transactionId, setTransactionId] = useState(params.transactionId || '');
  const [isNavigating, setIsNavigating] = useState(false);

  // Form state
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Validation errors
  const [errors, setErrors] = useState({
    email: '',
    whatsapp: '',
    terms: ''
  });

  // Card field state
  const [cardFieldsValid, setCardFieldsValid] = useState({
    number: false,
    expiry: false,
    cvv: false
  });

  // Navigation items
  const navItems = ['HOME', 'ABOUT US', 'TERMS OF SERVICE', 'CONTACT US', 'SUPPORT'];

  // Scroll to top on mount and route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Clear forms on back navigation and protect route
  useEffect(() => {
    // Check if user has valid state, if not redirect to wallet
    if (!state?.lkrAmount && !location.state) {
      navigate('/dashboard/wallet', { replace: true });
      return;
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        // Clear all form fields on back/forward navigation
        setEmail('');
        setWhatsapp('');
        setAgreeToTerms(false);
        setErrors({ email: '', whatsapp: '', terms: '' });
      }
    };

    const handlePopState = () => {
      // Clear forms when browser back/forward is used
      setEmail('');
      setWhatsapp('');
      setAgreeToTerms(false);
      setErrors({ email: '', whatsapp: '', terms: '' });
    };

    // Clear on mount
    setEmail('');
    setWhatsapp('');
    setAgreeToTerms(false);
    setErrors({ email: '', whatsapp: '', terms: '' });
    
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('popstate', handlePopState);
    
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [state, location.state, navigate]);

  // Generate transaction ID and update URL
  useEffect(() => {
    if (!transactionId && state?.lkrAmount) {
      const newTransactionId = generateTransactionId();
      setTransactionId(newTransactionId);
      
      // Update URL with transaction ID without triggering reload
      navigate(`/dashboard/checkout/${newTransactionId}`, { 
        replace: true,
        state: { lkrAmount: state.lkrAmount }
      });
    }
  }, [state?.lkrAmount, transactionId, navigate]);

  // Load user data if logged in
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setCurrentUser(user);
        setEmail(user.email || '');
      }
    });
    return () => unsubscribe();
  }, []);

  // PayPal configuration for card fields
  const paypalOptions = {
    clientId: PAYPAL_CLIENT_ID,
    currency: 'USD',
    intent: 'capture',
    components: 'card-fields', // Only load card fields component
  };

  // Transaction ID generator
  const generateTransactionId = () => {
    const prefix = 'FT';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  };

  // Navigation with loading buffer
  const navigateWithBuffer = (path: string, state?: any) => {
    setIsNavigating(true);
    
    setTimeout(() => {
      navigate(path, state);
      setTimeout(() => setIsNavigating(false), 100);
    }, 300);
  };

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
        newErrors.whatsapp = 'Enter a valid Sri Lanka WhatsApp number';
      }
    }

    if (!agreeToTerms) {
      newErrors.terms = 'You must agree to the terms';
    }

    setErrors(newErrors);
    return !Object.values(newErrors).some(error => error !== '');
  };

  // Create order for card payment
  const createCardOrder = async () => {
    if (!validateForm()) {
      throw new Error('Please fix form errors');
    }

    try {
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
          transactionId
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to create order: ${error}`);
      }

      const order = await response.json();
      return order.id;
    } catch (error) {
      console.error('Order creation error:', error);
      setError('Failed to initialize payment. Please try again.');
      throw error;
    }
  };

  // Handle successful card payment
  const onCardApprove = async (data: any) => {
    setProcessing(true);
    setError('');

    try {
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
          transactionId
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
          payerName: captureData.payer?.name?.given_name || 'Customer'
        });

        setSuccess(true);
      }
    } catch (error) {
      console.error('Payment capture error:', error);
      setError('Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  // Validate number function
  const isValidNumber = (value: any): boolean => {
    return typeof value === 'number' && !isNaN(value) && value > 0;
  };

  // Format USD amount safely
  const formatUsdAmount = (amount: any): string => {
    if (isValidNumber(amount)) {
      return amount.toFixed(2);
    }
    return '0.00';
  };

  // Format exchange rate safely
  const formatExchangeRate = (rate: any): string => {
    if (isValidNumber(rate)) {
      return (1 / rate).toFixed(2);
    }
    return '0.00';
  };

  // Refresh exchange rate
const handleRefreshRate = async () => {
  setLoadingRate(true);
  try {
    const rate = await getLkrToUsdRate();
    console.log('Refresh - Received rate:', rate);
    
    if (rate && typeof rate === 'number' && !isNaN(rate) && rate > 0) {
      setExchangeRate(rate);
      
      // Use sync version with the new rate
      const calculatedUsd = convertLkrToUsd(lkrAmount, rate);
      console.log('Refresh - Calculated USD:', calculatedUsd);
      setUsdAmount(calculatedUsd);
    } else {
      throw new Error('Invalid rate');
    }
  } catch (error) {
    console.error('Failed to refresh rate:', error);
  } finally {
    setLoadingRate(false);
  }
};

  // Fetch real exchange rate on mount
useEffect(() => {
  const fetchExchangeRate = async () => {
    setLoadingRate(true);
    try {
      console.log('Fetching exchange rate...');
      
      // Get the latest exchange rate
      const rate = await getLkrToUsdRate();
      console.log('Received rate:', rate);
      
      // Validate the rate
      if (rate && typeof rate === 'number' && !isNaN(rate) && rate > 0) {
        setExchangeRate(rate);
        
        // Use the sync version with the rate we just fetched
        const convertedUsd = convertLkrToUsd(lkrAmount, rate);
        console.log('Converted USD:', convertedUsd);
        
        if (convertedUsd && typeof convertedUsd === 'number' && !isNaN(convertedUsd)) {
          setUsdAmount(convertedUsd);
        } else {
          // Manual calculation as last resort
          setUsdAmount(lkrAmount * rate);
        }
      } else {
        throw new Error(`Invalid rate received: ${rate}`);
      }
    } catch (error) {
      console.error('Failed to fetch exchange rate:', error);
      // Fallback rate
      const fallbackRate = 0.003225;
      setExchangeRate(fallbackRate);
      
      // Manual calculation
      setUsdAmount(lkrAmount * fallbackRate);
    } finally {
      setLoadingRate(false);
    }
  };

  fetchExchangeRate();
}, [lkrAmount]);

  // Generate Premium PDF Receipt
  const generatePremiumPDFReceipt = () => {
    if (!paymentRecord) return;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Brand Colors
    const primaryColor = [37, 99, 235]; // Blue-600
    const secondaryColor = [15, 23, 42]; // Slate-900
    const accentColor = [245, 158, 11]; // Amber-500

    // Header with Branding
    pdf.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.rect(0, 0, 210, 50, 'F');

    // Company Name
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(28);
    pdf.setFont('helvetica', 'bold');
    pdf.text('DZD-MARKETING', 105, 25, { align: 'center' });

    // Tagline
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Premium Digital Services', 105, 35, { align: 'center' });

    // Receipt Title
    pdf.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text('PAYMENT RECEIPT', 105, 65, { align: 'center' });

    // Decorative Line
    pdf.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.setLineWidth(0.5);
    pdf.line(70, 70, 140, 70);

    // Receipt Details - Two Column Layout
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    
    // Left Column
    pdf.text('Receipt Number:', 20, 85);
    pdf.text('Date:', 20, 92);
    pdf.text('Time:', 20, 99);
    
    // Right Column Values
    pdf.setFont('helvetica', 'bold');
    pdf.text(`RCP-${paymentRecord.transactionId.slice(-8)}`, 70, 85);
    pdf.text(new Date(paymentRecord.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }), 70, 92);
    pdf.text(new Date(paymentRecord.createdAt).toLocaleTimeString(), 70, 99);

    // Customer Information Section
    pdf.setFillColor(245, 247, 250);
    pdf.rect(20, 110, 170, 35, 'F');
    
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.text('CUSTOMER INFORMATION', 25, 120);
    
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    pdf.text(`Email: ${paymentRecord.email}`, 25, 130);
    pdf.text(`WhatsApp: ${paymentRecord.whatsapp}`, 25, 138);

    // Transaction Details Section
    pdf.setFillColor(245, 247, 250);
    pdf.rect(20, 155, 170, 30, 'F');
    
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.text('TRANSACTION DETAILS', 25, 165);
    
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    pdf.text(`Transaction ID: ${paymentRecord.transactionId}`, 25, 175);
    pdf.text(`Payment Method: Credit/Debit Card`, 25, 183);

    // Payment Summary Table
    const startY = 200;
    
    // Table Header
    pdf.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.rect(20, startY, 170, 10, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text('Description', 25, startY + 7);
    pdf.text('Amount', 165, startY + 7, { align: 'right' });

    // Table Rows
    pdf.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    pdf.setFontSize(10);
    
    // Row 1
    pdf.setFont('helvetica', 'normal');
    pdf.text('Amount (LKR)', 25, startY + 20);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`LKR ${paymentRecord.lkrAmount.toFixed(2)}`, 165, startY + 20, { align: 'right' });
    
    // Row 2
    pdf.setFont('helvetica', 'normal');
    pdf.text('Amount (USD)', 25, startY + 30);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`$${paymentRecord.usdAmount.toFixed(2)}`, 165, startY + 30, { align: 'right' });
    
    // Row 3
    pdf.setFont('helvetica', 'normal');
    pdf.text('Exchange Rate', 25, startY + 40);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`1 USD = ${(1/paymentRecord.exchangeRate).toFixed(2)} LKR`, 165, startY + 40, { align: 'right' });

    // Total Line
    pdf.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.setLineWidth(0.3);
    pdf.line(20, startY + 47, 190, startY + 47);

    // Grand Total
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    pdf.text('TOTAL PAID:', 25, startY + 60);
    pdf.text(`LKR ${paymentRecord.lkrAmount.toFixed(2)}`, 165, startY + 60, { align: 'right' });

    // Footer with Branding
    pdf.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    pdf.rect(0, 250, 210, 47, 'F');
    
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('DZD-MARKETING', 105, 265, { align: 'center' });
    
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Thank you for your business!', 105, 275, { align: 'center' });
    pdf.text('This is an electronically generated receipt. No signature required.', 105, 282, { align: 'center' });
    
    // QR Code Simulation (Decorative)
    pdf.setFillColor(255, 255, 255);
    for(let i = 0; i < 6; i++) {
      for(let j = 0; j < 6; j++) {
        if((i + j) % 2 === 0) {
          pdf.rect(170 + i*3, 260 + j*3, 2, 2, 'F');
        }
      }
    }

    // Save PDF
    pdf.save(`DZD-Receipt-${paymentRecord.transactionId.slice(0, 8)}.pdf`);
  };

  // Copy transaction ID
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Loading guard - IMPROVED VERSION
  if (loadingRate || !exchangeRate || exchangeRate === 0 || typeof exchangeRate !== 'number' || isNaN(exchangeRate)) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-gray-600">Fetching latest exchange rates...</p>
        </div>
      </div>
    );
  }

  // Success State - Premium Receipt Screen
  if (success && paymentRecord) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Navigation */}
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="text-xl font-bold text-blue-600">DZD MARKETING</div>
              
              {/* Desktop Navigation */}
              <div className="hidden md:flex space-x-8">
                {navItems.map((item) => (
                  <a key={item} href="#" className="text-sm text-gray-600 hover:text-blue-600">
                    {item}
                  </a>
                ))}
              </div>

              {/* Mobile Menu Button */}
              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg hover:bg-gray-100"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>

            {/* Mobile Navigation */}
            {mobileMenuOpen && (
              <div className="md:hidden py-3 border-t border-gray-200">
                {navItems.map((item) => (
                  <a key={item} href="#" className="block py-2 text-sm text-gray-600 hover:text-blue-600">
                    {item}
                  </a>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-3xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-8 md:py-12">
          {/* Success Header */}
          <div className="text-center mb-6 sm:mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-green-100 rounded-full mb-3 sm:mb-4">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-2 px-2">
              Payment Successful!
            </h1>
            <p className="text-sm sm:text-base text-gray-600 mb-3 px-3">
              Your wallet has been credited with LKR {paymentRecord.lkrAmount.toFixed(2)}
            </p>
            <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-green-50 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full">
              <BadgeCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" />
              <span className="text-xs sm:text-sm font-medium text-green-700">Transaction Confirmed</span>
            </div>
          </div>

          {/* Premium Receipt Card */}
          <div className="bg-white rounded-lg sm:rounded-xl shadow-md sm:shadow-lg border border-gray-200 overflow-hidden mb-6 sm:mb-8">
            {/* Receipt Header with Branding */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-5 md:px-6 py-4 sm:py-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-1.5 sm:gap-2">
                    <Award className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="break-words">DZD-MARKETING</span>
                  </h2>
                  <p className="text-blue-100 text-xs sm:text-sm mt-0.5 sm:mt-1">Premium Digital Services</p>
                </div>
                <div className="bg-white/10 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg self-start sm:self-auto">
                  <p className="text-[10px] sm:text-xs text-blue-200">Receipt #</p>
                  <p className="text-xs sm:text-sm font-bold text-white break-all">RCP-{paymentRecord.transactionId.slice(-8)}</p>
                </div>
              </div>
            </div>

            {/* Receipt Body */}
            <div className="p-4 sm:p-5 md:p-6">
              {/* Date & Time */}
              <div className="flex flex-col xs:flex-row xs:justify-between xs:items-center gap-2 xs:gap-0 text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="break-words">{new Date(paymentRecord.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}</span>
                </div>
                <span className="xs:text-right ml-5 xs:ml-0">{new Date(paymentRecord.createdAt).toLocaleTimeString()}</span>
              </div>

              {/* Customer Details - Premium Card */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-lg sm:rounded-xl p-4 sm:p-5 mb-4 sm:mb-6">
                <h3 className="text-[10px] sm:text-xs font-semibold text-blue-600 uppercase tracking-wider mb-3 sm:mb-4 flex items-center gap-1.5 sm:gap-2">
                  <Gem className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>Customer Information</span>
                </h3>
                <div className="space-y-2.5 sm:space-y-3">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] sm:text-xs text-gray-500">Email</p>
                      <p className="text-xs sm:text-sm font-medium text-gray-900 break-all">{paymentRecord.email}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:gap-3">
                    <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] sm:text-xs text-gray-500">WhatsApp</p>
                      <p className="text-xs sm:text-sm font-medium text-gray-900 break-all">{paymentRecord.whatsapp}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Transaction ID - Premium Card */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-lg sm:rounded-xl p-4 sm:p-5 mb-4 sm:mb-6">
                <h3 className="text-[10px] sm:text-xs font-semibold text-blue-600 uppercase tracking-wider mb-3 sm:mb-4 flex items-center gap-1.5 sm:gap-2">
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>Transaction Details</span>
                </h3>
                <div className="space-y-2.5 sm:space-y-3">
                  <div className="flex flex-col xs:flex-row xs:items-center xs:justify-between gap-2 xs:gap-0">
                    <span className="text-[10px] sm:text-xs text-gray-500">Transaction ID</span>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <code className="text-[10px] sm:text-xs bg-white px-2 py-1 rounded border border-gray-200 truncate max-w-[140px] xs:max-w-[180px] sm:max-w-none">
                        {paymentRecord.transactionId.slice(0, 12)}...
                      </code>
                      <button
                        onClick={() => copyToClipboard(paymentRecord.transactionId)}
                        className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors shrink-0"
                      >
                        {copied ? 
                          <Check className="w-3 h-3 sm:w-4 sm:h-4 text-green-600" /> : 
                          <Copy className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400" />
                        }
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col xs:flex-row xs:items-center xs:justify-between gap-2 xs:gap-0">
                    <span className="text-[10px] sm:text-xs text-gray-500">Payment Method</span>
                    <span className="text-xs sm:text-sm font-medium text-gray-700 break-words">Credit/Debit Card</span>
                  </div>
                </div>
              </div>

              {/* Payment Summary - Premium Table */}
              <div className="bg-gray-50 rounded-lg sm:rounded-xl p-4 sm:p-5">
                <h3 className="text-[10px] sm:text-xs font-semibold text-blue-600 uppercase tracking-wider mb-3 sm:mb-4 flex items-center gap-1.5 sm:gap-2">
                  <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>Payment Summary</span>
                </h3>
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex justify-between items-center py-1.5 sm:py-2 border-b border-gray-200">
                    <span className="text-xs sm:text-sm text-gray-600">Amount in LKR</span>
                    <span className="text-base sm:text-lg font-bold text-gray-900">LKR {paymentRecord.lkrAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 sm:py-2 border-b border-gray-200">
                    <span className="text-xs sm:text-sm text-gray-600">Amount in USD</span>
                    <span className="text-sm sm:text-base font-semibold text-gray-800">${paymentRecord.usdAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 sm:py-2">
                    <span className="text-xs sm:text-sm text-gray-600">Exchange Rate</span>
                    <span className="text-[10px] sm:text-xs font-medium text-blue-600 bg-blue-50 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">
                      1 USD = {(1/paymentRecord.exchangeRate).toFixed(2)} LKR
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 sm:pt-3 mt-1 sm:mt-2 border-t-2 border-dashed border-gray-300">
                    <span className="text-xs sm:text-sm font-semibold text-gray-700">Total Paid</span>
                    <span className="text-lg sm:text-xl font-bold text-blue-600">LKR {paymentRecord.lkrAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Footer Note */}
              <div className="mt-4 sm:mt-6 text-center">
                <p className="text-[10px] sm:text-xs text-gray-400 px-2">
                  This receipt will be sent to your email and WhatsApp
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col xs:flex-row gap-2 sm:gap-3 justify-center px-2">
            <button
              onClick={generatePremiumPDFReceipt}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-medium transition-colors shadow-md hover:shadow-lg w-full xs:w-auto"
            >
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Download PDF</span>
            </button>
            <button
              onClick={() => navigate('/dashboard/wallet')}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-medium transition-colors w-full xs:w-auto"
            >
              <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Go to Wallet</span>
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Checkout State
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation with higher z-index */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="text-xl font-bold text-blue-600">DZD MARKETING</div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex space-x-8">
              {navItems.map((item) => (
                <a key={item} href="#" className="text-sm text-gray-600 hover:text-blue-600">
                  {item}
                </a>
              ))}
            </div>

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className="md:hidden py-3 border-t border-gray-200">
              {navItems.map((item) => (
                <a key={item} href="#" className="block py-2 text-sm text-gray-600 hover:text-blue-600">
                  {item}
                </a>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="min-h-screen bg-white py-14 px-4">
        <div className="max-w-7xl mx-auto">

          {/* Transaction ID Display */}
          <div className="text-center mb-4">
            <p className="text-xs text-gray-400">
              Transaction ID: <span className="font-mono font-medium">{transactionId || 'FT-9920-XPB-2024'}</span>
            </p>
          </div>

          {/* Section Heading */}
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Complete Your Payment
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Secure checkout powered by PayPal with real-time exchange rates and instant confirmation
            </p>
            <div className="w-24 h-1 bg-gradient-to-r from-orange-500 to-blue-500 mx-auto mt-4 rounded-full"></div>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

            {/* ================= LEFT CARD ================= */}
            <div className="relative rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-gray-800 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.4)] overflow-hidden">

              {/* Soft Glow Aura */}
              <div className="absolute -inset-1 bg-gradient-to-r from-orange-400/20 via-transparent to-blue-400/20 blur-2xl opacity-40 pointer-events-none" />

              <div className="relative p-6 sm:p-8">

                {/* Total Payable - WITH SAFE FORMATTING */}
                <div className="mb-8">
                  <p className="text-sm text-gray-400 mb-2">Total Payable Amount</p>
                  <div className="flex flex-wrap items-end gap-2 sm:gap-3">
                    <span className="text-3xl sm:text-4xl font-bold text-white">
                      ${formatUsdAmount(usdAmount)}
                    </span>
                    <span className="text-base sm:text-lg text-gray-400 mb-1">USD</span>
                  </div>
                  <p className="text-orange-400 font-medium mt-2">
                    LKR {lkrAmount?.toFixed(2) || '0.00'}
                  </p>
                </div>

                {/* Exchange Info - WITH SAFE FORMATTING */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 sm:p-5 mb-8 backdrop-blur-md">
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-xs uppercase tracking-widest text-gray-400">
                      Exchange Information
                    </p>
                    <button
                      onClick={handleRefreshRate}
                      disabled={loadingRate}
                      className="p-2 rounded-md hover:bg-white/10 transition"
                    >
                      <RefreshCw
                        className={`w-4 h-4 text-gray-300 ${
                          loadingRate ? "animate-spin" : ""
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:justify-between gap-3 sm:gap-0 text-sm">
                    <div>
                      <p className="text-gray-400">Base Currency</p>
                      <p className="text-white font-medium">USD</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-gray-400">Current Rate</p>
                      <p className="text-orange-400 font-medium">
                        1USD = {formatExchangeRate(exchangeRate)} LKR
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Fields Component */}
                <div className="mb-8">
                  <PayPalScriptProvider options={paypalOptions}>
                    <PayPalCardFieldsProvider
                      createOrder={createCardOrder}
                      onApprove={onCardApprove}
                      onError={(err) => {
                        console.error('Card error:', err);
                        setError('Payment failed. Please check your card details.');
                      }}
                      onValidate={({ errors }) => {
                        setCardFieldsValid({
                          number: !errors.number,
                          expiry: !errors.expiryDate,
                          cvv: !errors.cvv
                        });
                      }}
                    >
                      <div className="space-y-4">
                        {/* Card Number Field */}
                        <div>
                          <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">
                            Card Number
                          </label>
                          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white">
                            <PayPalCardFieldsForm.CardNumberField className="w-full bg-transparent outline-none text-white placeholder-gray-500" />
                          </div>
                        </div>

                        {/* Expiry and CVV Row */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">
                              Expiry Date
                            </label>
                            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white">
                              <PayPalCardFieldsForm.ExpiryField className="w-full bg-transparent outline-none text-white placeholder-gray-500" />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">
                              CVV
                            </label>
                            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white">
                              <PayPalCardFieldsForm.CVVField className="w-full bg-transparent outline-none text-white placeholder-gray-500" />
                            </div>
                          </div>
                        </div>

                        {/* Submit Button */}
                        <button
                          type="submit"
                          disabled={processing || !agreeToTerms || !cardFieldsValid.number || !cardFieldsValid.expiry || !cardFieldsValid.cvv}
                          className="w-full bg-gradient-to-r from-orange-500 to-blue-500 text-white py-3 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                        >
                          {processing ? (
                            <span className="flex items-center justify-center gap-2">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Processing...
                            </span>
                          ) : (
                            'Pay Now'
                          )}
                        </button>
                      </div>
                    </PayPalCardFieldsProvider>
                  </PayPalScriptProvider>
                  
                  {processing && (
                    <div className="flex items-center justify-center gap-2 mt-3 text-orange-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm font-medium">Processing Secure Payment...</span>
                    </div>
                  )}
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3">
                    <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                    <p className="text-sm text-red-400">{error}</p>
                  </div>
                )}

                {/* Security - Fixed Mobile Layout */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-0 sm:flex sm:justify-between text-xs text-gray-400 border-t border-white/10 pt-6">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 shrink-0" />
                    <span className="truncate">SSL</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Fingerprint className="w-4 h-4 shrink-0" />
                    <span className="truncate">BIOMETRIC</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 shrink-0" />
                    <span className="truncate">SECUREPAY</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium bg-white/10 px-2 py-1 rounded-full">PCI-DSS</span>
                  </div>
                </div>

                {/* Live Rate Indicator */}
                <div className="flex items-center gap-2 mt-4">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-400">Live Rate</span>
                  <span className="text-xs text-gray-500 ml-auto">
                    {new Date().toLocaleTimeString()}
                  </span>
                </div>

              </div>
            </div>

            {/* ================= RIGHT CARD ================= */}
            <div className="relative rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-gray-800 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.4)] overflow-hidden">

              <div className="absolute -inset-1 bg-gradient-to-r from-blue-400/20 via-transparent to-orange-400/20 blur-2xl opacity-40 pointer-events-none" />

              <div className="relative p-6 sm:p-8">

                <div className="mb-8">
                  <h2 className="text-xl font-semibold text-white">
                    Checkout Details
                  </h2>
                  <p className="text-sm text-gray-400 mt-2">
                    Please provide your contact information to finalize the transaction.
                  </p>
                </div>

                {/* Email */}
                <div className="mb-6">
                  <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 transition"
                  />
                  {errors.email && (
                    <p className="text-xs text-red-400 mt-2 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* WhatsApp */}
                <div className="mb-6">
                  <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+94 XX XXX XXXX"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 transition"
                  />
                  {errors.whatsapp && (
                    <p className="text-xs text-red-400 mt-2 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.whatsapp}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                    <Smartphone className="w-3 h-3" />
                    Sri Lanka format: +94 76 123 4567
                  </p>
                </div>

                {/* Terms */}
                <div className="mb-6">
                  <label className="flex items-start gap-3 text-sm text-gray-400">
                    <input
                      type="checkbox"
                      checked={agreeToTerms}
                      onChange={(e) => setAgreeToTerms(e.target.checked)}
                      className="mt-1 accent-orange-500"
                    />
                    <span>
                      I agree to the{" "}
                      <span className="text-orange-400 hover:underline cursor-pointer">
                        Terms of Service
                      </span>{" "}
                      and{" "}
                      <span className="text-orange-400 hover:underline cursor-pointer">
                        Privacy Policy
                      </span>
                    </span>
                  </label>
                  {errors.terms && (
                    <p className="text-xs text-red-400 mt-2 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.terms}
                    </p>
                  )}
                </div>

                {/* Transaction ID */}
                <div className="text-center mt-8 pt-6 border-t border-white/10">
                  <p className="text-xs text-gray-500">
                    TRANSACTION ID: {transactionId}
                  </p>
                  <p className="text-xs text-gray-600 mt-2">
                    Authorized Payment Gateway Partner
                  </p>
                </div>

              </div>
            </div>

          </div>

          {/* ================= CUSTOM FOOTER NOTE ================= */}
          <div className="mt-16 text-center">
            <div className="inline-block bg-gray-50 border border-gray-200 rounded-full px-6 py-3 shadow-sm">
              <p className="text-sm text-gray-600">
                🔒 Secure payments powered by trusted gateway partners.  
                Your transaction is encrypted and protected at every step.
              </p>
            </div>

            <p className="text-xs text-gray-400 mt-4">
              © {new Date().getFullYear()} DZD-MARKETING. All rights reserved.
            </p>
          </div>

        </div>
      </main>
    </div>
  );
}
