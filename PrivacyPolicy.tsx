import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  FileText, 
  AlertCircle, 
  CheckCircle, 
  XCircle,
  Clock,
  Users,
  CreditCard,
  RefreshCw,
  Ban,
  Scale,
  Gavel,
  Eye,
  Zap,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Lock,
  Database
} from 'lucide-react';
import { auth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import Footer from './Footer';

export default function PrivacyPolicyPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);

  // Check auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Table of Contents data
  const tocItems = [
    { id: 'collection', title: '1. Information We Collect' },
    { id: 'usage', title: '2. How We Use Information' },
    { id: 'sharing', title: '3. Information Sharing' },
    { id: 'security', title: '4. Data Security' },
    { id: 'rights', title: '5. Your Rights & Choices' },
    { id: 'cookies', title: '6. Cookies & Tracking' },
    { id: 'children', title: '7. Children\'s Privacy' },
    { id: 'changes', title: '8. Changes to Policy' },
    { id: 'contact', title: '9. Contact Information' }
  ];

  // Last updated date
  const lastUpdated = "May 23, 2026";

  return (
    <div className="min-h-screen bg-[#fcfdfe] dark:bg-[#020617]">
      {/* ========== NAVBAR (Copy your Navbar component here) ========== */}
      <nav className="fixed top-0 left-0 w-full bg-white dark:bg-[#050b1a] border-b border-slate-200 dark:border-white/5 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 lg:h-20">
            {/* Logo */}
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-8 h-8 lg:w-10 lg:h-10 bg-blue-600 rounded-lg lg:rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
                <Zap size={16} className="lg:w-5 lg:h-5" fill="white" />
              </div>
              <span className="text-lg lg:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
                DzD <span className="text-blue-600">Marketing</span>
              </span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              <button onClick={() => navigate('/')} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 text-sm font-bold transition-colors">
                Home
              </button>
              <button onClick={() => navigate('/about-us')} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 text-sm font-bold transition-colors">
                About
              </button>
              <button onClick={() => navigate('/privacy-policy')} className="px-4 py-2 text-blue-600 dark:text-blue-400 text-sm font-bold border-b-2 border-blue-600">
                Privacy
              </button>
              <button onClick={() => navigate('/terms-of-service')} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 text-sm font-bold transition-colors">
                Terms
              </button>
              <button onClick={() => navigate('/contact')} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 text-sm font-bold transition-colors">
                Contact
              </button>
            </div>

            {/* Auth Buttons */}
            <div className="flex items-center gap-3">
              {user ? (
                <button 
                  onClick={() => navigate('/dashboard')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/30"
                >
                  Dashboard
                </button>
              ) : (
                <>
                  <button 
                    onClick={() => navigate('/login')}
                    className="hidden md:block text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 text-sm font-bold transition-colors"
                  >
                    Sign In
                  </button>
                  <button 
                    onClick={() => navigate('/signup')}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/30"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Spacer for fixed navbar */}
      <div className="h-16 lg:h-20"></div>

      {/* Hero Section */}
      <div className="relative pt-20 lg:pt-24 pb-12 lg:pb-16 bg-gradient-to-b from-blue-50/50 to-transparent dark:from-blue-950/10 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-10"></div>
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -left-20 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 bg-blue-100 dark:bg-blue-900/30 px-4 py-2 rounded-full mb-6">
              <ShieldCheck size={14} className="text-blue-600 dark:text-blue-400" />
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Data Protection
              </span>
            </div>
            
            <h1 className="text-4xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tighter mb-4">
              Privacy <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">Policy</span>
            </h1>
            
            <p className="text-lg lg:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mb-6">
              How we collect, use, and protect your personal information at DzD Marketing.
            </p>
            
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <Clock size={16} />
              <span>Last Updated: {lastUpdated}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Table of Contents - Sidebar */}
          <div className="lg:w-1/4">
            <div className="sticky top-24 bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText size={18} className="text-blue-600" />
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                  Contents
                </h3>
              </div>
              
              <ul className="space-y-2">
                {tocItems.map((item) => (
                  <li key={item.id}>
                    <a 
                      href={`#${item.id}`}
                      className="text-xs lg:text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 transition-colors block py-1"
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
              
              <div className="mt-6 pt-6 border-t border-slate-200 dark:border-white/5">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-500 bg-blue-50 dark:bg-blue-950/30 p-3 rounded-xl">
                  <Lock size={16} />
                  <p className="text-[10px] font-bold uppercase tracking-wider">
                    Your Data is Secure
                  </p>
                </div>
              </div>

              {/* User Status Badge */}
              {user && (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-white/5">
                  <div className="bg-blue-50 dark:bg-blue-950/30 p-3 rounded-xl">
                    <p className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
                      Signed in as
                    </p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Policy Content */}
          <div className="lg:w-3/4">
            <div className="bg-white dark:bg-[#0f172a]/40 rounded-3xl border border-slate-200 dark:border-white/5 p-6 lg:p-10 shadow-sm">
              
              {/* Introduction */}
              <div className="mb-10 pb-10 border-b border-slate-200 dark:border-white/5">
                <h2 className="text-xl lg:text-2xl font-black text-slate-900 dark:text-white mb-4">
                  Welcome to DzD Marketing Privacy Policy
                </h2>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                  At DzD Marketing, we value your privacy and are committed to protecting your personal data. 
                  This Privacy Policy explains how we collect, use, disclose, and safeguard your information when 
                  you visit our website or use our services.
                </p>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, 
                  please do not access the site.
                </p>
              </div>
              
              {/* Sections */}
              <div className="space-y-10">
                
                {/* 1. Information We Collect */}
                <section id="collection" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">1</span>
                    Information We Collect
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                    We may collect information about you in a variety of ways. The information we may collect on the Site includes:
                  </p>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white mb-2">Personal Data</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                        Personally identifiable information, such as your name, email address, and telephone number, 
                        and demographic information that you voluntarily give to us when you register with the Site 
                        or when you choose to participate in various activities related to the Site.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white mb-2">Derivative Data</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                        Information our servers automatically collect when you access the Site, such as your IP address, 
                        your browser type, your operating system, your access times, and the pages you have viewed directly 
                        before and after accessing the Site.
                      </p>
                    </div>
                    
                    <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-xl mt-4">
                      <h4 className="font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                        <Zap size={16} className="text-blue-600" /> 
                        Order Information (SMM Specific)
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        When you place an order for our SMM services, we collect target links (such as social media post URLs or profile usernames). 
                        <strong className="text-slate-900 dark:text-white"> We NEVER ask for, collect, or store your passwords for any social media platform. </strong> 
                        All services are performed strictly on public profiles.
                      </p>
                    </div>
                  </div>
                </section>
                
                {/* 2. How We Use Information */}
                <section id="usage" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">2</span>
                    How We Use Your Information
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                    Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience. 
                    Specifically, we may use information collected about you via the Site to:
                  </p>
                  <ul className="list-disc pl-5 text-slate-500 dark:text-slate-400 space-y-2">
                    <li>Create and manage your account.</li>
                    <li>Process your transactions and send you related information.</li>
                    <li>Provide, operate, and maintain our website.</li>
                    <li>Improve, personalize, and expand our website.</li>
                    <li>Understand and analyze how you use our website.</li>
                    <li>Communicate with you, either directly or through one of our partners, for customer service.</li>
                    <li>Send you marketing and promotional communications.</li>
                  </ul>
                </section>
                
                {/* 3. Information Sharing */}
                <section id="sharing" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">3</span>
                    Information Sharing
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                    We may share information we have collected about you in certain situations. Your information may be disclosed as follows:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
                      <div className="flex items-center gap-2 mb-2">
                        <Database size={16} className="text-blue-600" />
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Service Providers</h4>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        We may share your information with third parties that perform services for us or on our behalf, 
                        including payment processing, data analysis, email delivery, and hosting services.
                      </p>
                    </div>
                    
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
                      <div className="flex items-center gap-2 mb-2">
                        <Users size={16} className="text-blue-600" />
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">SMM API Partners</h4>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        To deliver the social media engagement services you purchase, we securely share necessary order details (such as target URLs or usernames) with our third-party SMM API providers.
                      </p>
                    </div>
                    
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
                      <div className="flex items-center gap-2 mb-2">
                        <Gavel size={16} className="text-blue-600" />
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Law Enforcement</h4>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        If we believe the release of information about you is necessary to respond to legal process, 
                        to investigate or remedy potential violations of our policies, or to protect the rights.
                      </p>
                    </div>
                  </div>
                </section>
                
                {/* 4. Data Security */}
                <section id="security" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">4</span>
                    Data Security
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                    We use administrative, technical, and physical security measures to help protect your personal information. 
                    While we have taken reasonable steps to secure the personal information you provide to us, please be aware 
                    that despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission 
                    can be guaranteed against any interception or other type of misuse.
                  </p>
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-xl mt-3">
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 flex items-start gap-2">
                      <Shield size={16} className="flex-shrink-0 mt-0.5" />
                      <span>We prioritize your data security but encourage you to use strong passwords and secure networks.</span>
                    </p>
                  </div>
                </section>

                {/* 5. Your Rights */}
                <section id="rights" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">5</span>
                    Your Rights & Choices
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                    Depending on your location, you may have the following rights regarding your personal information:
                  </p>
                  <ul className="list-disc pl-5 text-slate-500 dark:text-slate-400 space-y-2">
                    <li>The right to access and receive a copy of your personal data.</li>
                    <li>The right to rectify any inaccurate personal data.</li>
                    <li>The right to request the deletion of your personal data.</li>
                    <li>The right to restrict or object to the processing of your data.</li>
                  </ul>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed mt-3">
                    To exercise these rights, please contact us at the email provided in the Contact Information section.
                  </p>
                </section>

                {/* 6. Cookies & Tracking */}
                <section id="cookies" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">6</span>
                    Cookies & Tracking Technologies
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                    We may use cookies, web beacons, tracking pixels, and other tracking technologies on the Site to help 
                    customize the Site and improve your experience. When you access the Site, your personal information is 
                    not collected through the use of tracking technology. Most browsers are set to accept cookies by default. 
                    You can remove or reject cookies, but be aware that such action could affect the availability and 
                    functionality of the Site.
                  </p>
                </section>

                {/* 7. Children's Privacy */}
                <section id="children" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">7</span>
                    Children's Privacy
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                    We do not knowingly solicit information from or market to children under the age of 13. If you become aware 
                    of any data we have collected from children under age 13, please contact us using the contact information provided below.
                  </p>
                </section>

                {/* 8. Changes to Policy */}
                <section id="changes" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">8</span>
                    Changes to This Policy
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                    We may update this Privacy Policy from time to time in order to reflect, for example, changes to our practices 
                    or for other operational, legal, or regulatory reasons. We will alert you about any changes by updating the 
                    "Last Updated" date of this Privacy Policy.
                  </p>
                </section>
                
                {/* 9. Contact Information */}
                <section id="contact" className="scroll-mt-24">
                  <h3 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs">9</span>
                    Contact Information
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                    If you have questions or comments about this Privacy Policy, please contact us at:
                  </p>
                  
                  <div className="bg-slate-50 dark:bg-white/5 p-6 rounded-xl space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                        <Mail size={16} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Email</p>
                        <p className="text-sm font-black text-slate-900 dark:text-white">support@dzd-marketing.site</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                        <Phone size={16} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Phone</p>
                        <p className="text-sm font-black text-slate-900 dark:text-white">+94 77 612 1326</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                        <MapPin size={16} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Address</p>
                        <p className="text-sm font-black text-slate-900 dark:text-white">Sri Lanka</p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
              
              {/* Acceptance Bar */}
              <div className="mt-12 pt-8 border-t border-slate-200 dark:border-white/5">
                <div className="bg-blue-600/5 rounded-2xl p-6 text-center">
                  <Shield size={24} className="mx-auto text-blue-600 mb-3" />
                  <p className="text-slate-600 dark:text-slate-300 text-sm mb-2">
                    Your privacy is critically important to us.
                  </p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    Last Updated: {lastUpdated}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
