import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  CheckCircle2, 
  Zap, 
  Smartphone, 
  LayoutGrid, 
  Award, 
  ShieldCheck, 
  Globe, 
  Rocket, 
  Database, 
  Users, 
  Clock, 
  TrendingUp,
  Instagram,
  Youtube,
  Music2,
  Facebook,
  Twitter,
  Send,
  Linkedin,
  Pin,
  HeadphonesIcon,
  DollarSign,
  BarChart3,
  Sparkles,
  Star,
  ChevronRight,
  ChevronLeft,
  Wallet,
  Repeat,
  Activity,
  Book,
  Mail,
  Phone,
  MapPin,
  Github,
  Twitter as TwitterIcon,
  Instagram as InstagramIcon,
  Facebook as FacebookIcon,
  Youtube as YoutubeIcon,
  ChevronUp,
  MessageCircle
} from 'lucide-react';
import Footer from './Footer';
import { auth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';

declare global {
  interface HTMLElement {
    dataset: DOMStringMap;
  }
}

const RevealSection: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className = "" }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsActive(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${isActive ? 'active' : ''} ${className}`}>
      {children}
    </div>
  );
};

export default function LandingPage({ onSignupClick }: { onSignupClick?: () => void }) {
  const navigate = useNavigate();
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [user, setUser] = useState<any>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const carouselStageRef = useRef<HTMLDivElement>(null);

  // Check auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

        const handleServicesPage = () => {
    if (user) {
      navigate('/dashboard/services');
    } else {
      onSignupClick?.();
    }
  };

  // 3D Carousel Logic
  useEffect(() => {
    type Position = 'center' | 'left1' | 'right1' | 'left2' | 'right2' | 'hidden-left' | 'hidden-right';
    type PosConfig = [number, number, number, number];
    
    const stage = carouselStageRef.current;
    if (!stage) return;
    
    const cards = stage.querySelectorAll('.phone-card');
    const totalCards = cards.length;
    let currentCenter = 2;
    let autoTimer: NodeJS.Timeout | null = null;
    let isAnimating = false;
    
    const posConfig: Record<Position, PosConfig> = {
      'center':       [0, 0, 1, 1],
      'left1':        [-1, 28, 0.82, 1],
      'right1':       [1, -28, 0.82, 1],
      'left2':        [-1, 45, 0.64, 0.55],
      'right2':       [1, -45, 0.64, 0.55],
      'hidden-left':  [-1, 60, 0.48, 0],
      'hidden-right': [1, -60, 0.48, 0],
    };
    
    function getPositionForOffset(cardIndex: number, centerIndex: number, total: number): Position {
      let offset = cardIndex - centerIndex;
      while (offset > Math.floor(total / 2)) offset -= total;
      while (offset < -Math.floor(total / 2)) offset += total;
      const posMap: Record<string, Position> = { 
        '-2': 'left2', 
        '-1': 'left1', 
        '0': 'center', 
        '1': 'right1', 
        '2': 'right2' 
      };
      return posMap[String(offset)] || (offset < 0 ? 'hidden-left' : 'hidden-right');
    }
    
    function applyCardStyles(): void {
      const vw = window.innerWidth;
      // Responsive card width & gap scaling
      let pw: number;
      let gaps: { g1: number; g2: number; gh: number };
      if (vw <= 480) {
        pw = 120;
        gaps = { g1: 130, g2: 220, gh: 320 };
      } else if (vw <= 768) {
        pw = 150;
        gaps = { g1: 165, g2: 280, gh: 400 };
      } else if (vw <= 1024) {
        pw = 190;
        gaps = { g1: 210, g2: 360, gh: 520 };
      } else {
        pw = 240;
        gaps = { g1: 280, g2: 480, gh: 700 };
      }
      cards.forEach((card) => {
        const pos = card.dataset.pos as Position;
        const cfg = posConfig[pos];
        if (!cfg) return;
        const gapKey = pos === 'center' ? 0 : pos === 'left1' || pos === 'right1' ? 'g1' : pos === 'left2' || pos === 'right2' ? 'g2' : 'gh';
        const tx = cfg[0] * (gapKey ? gaps[gapKey as keyof typeof gaps] : 0);
        (card as HTMLElement).style.width = pw + 'px';
        (card as HTMLElement).style.transform = `translateX(${tx}px) rotateY(${cfg[1]}deg) scale(${cfg[2]})`;
        (card as HTMLElement).style.opacity = String(cfg[3]);
      });
    }
    
    function updatePositions(): void {
      cards.forEach((card, i) => {
        (card as HTMLElement).dataset.pos = getPositionForOffset(i, currentCenter, totalCards);
      });
      const dots = document.querySelectorAll('.carousel-dot');
      dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentCenter);
      });
      applyCardStyles();
    }
    
    function goTo(index: number): void {
      if (isAnimating) return;
      isAnimating = true;
      currentCenter = ((index % totalCards) + totalCards) % totalCards;
      updatePositions();
      setTimeout(() => { isAnimating = false; }, 700);
    }
    
    function next(): void { goTo((currentCenter + 1) % totalCards); }
    function prev(): void { goTo((currentCenter - 1 + totalCards) % totalCards); }
    
    // Event listeners
    const nextBtn = document.getElementById('carouselNext');
    const prevBtn = document.getElementById('carouselPrev');
    if (nextBtn) nextBtn.addEventListener('click', next);
    if (prevBtn) prevBtn.addEventListener('click', prev);
    
    cards.forEach((card, i) => {
      card.addEventListener('click', function(this: HTMLElement) {
        if (this.dataset.pos !== 'center') goTo(i);
      });
    });
    
    // Auto play
    function startAuto(): void { 
      if (autoTimer) clearInterval(autoTimer);
      autoTimer = setInterval(next, 3500); 
    }
    function stopAuto(): void { 
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }
    
    stage.addEventListener('mouseenter', stopAuto);
    stage.addEventListener('mouseleave', startAuto);
    
    // Recalculate card positions/sizes on window resize
    function handleResize(): void { applyCardStyles(); }
    window.addEventListener('resize', handleResize);
    
    // Touch support
    let touchStartX = 0;
    let touchStartY = 0;
    stage.addEventListener('touchstart', function(e: TouchEvent) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchmove', function(e: TouchEvent) {
      const dx = Math.abs(e.touches[0].clientX - touchStartX);
      const dy = Math.abs(e.touches[0].clientY - touchStartY);
      // If horizontal swipe dominates, block page scroll
      if (dx > dy && dx > 10) {
        e.preventDefault();
      }
    }, { passive: false });
    stage.addEventListener('touchend', function(e: TouchEvent) {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) {
        diff > 0 ? next() : prev();
      }
    });
    
    // Create dots
    const dotsContainer = document.getElementById('carouselDots');
    if (dotsContainer) {
      dotsContainer.innerHTML = '';
      for (let i = 0; i < totalCards; i++) {
        const dot = document.createElement('div');
        dot.className = 'carousel-dot' + (i === currentCenter ? ' active' : '');
        dot.addEventListener('click', () => goTo(i));
        dotsContainer.appendChild(dot);
      }
    }


    
    // Init
    updatePositions();
    startAuto();
    
    return () => {
      if (autoTimer) clearInterval(autoTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // STATS DATA
  const stats = [
    { value: '10M+', label: 'Orders Completed', icon: <Activity size={20} />, color: 'blue' },
    { value: '50K+', label: 'Happy Clients', icon: <Users size={20} />, color: 'green' },
    { value: '1.2K+', label: 'Services Active', icon: <Sparkles size={20} />, color: 'purple' },
    { value: '99.9%', label: 'Uptime Status', icon: <ShieldCheck size={20} />, color: 'amber' }
  ];

  // SERVICES DATA
  const services = [
    { 
      name: 'WhatsApp', 
      icon: <MessageCircle size={24} />, 
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-500/10',
      textColor: 'text-green-500',
      features: [
        { label: 'Followers', value: '50-10K' },
        { label: 'Reactions', value: '50-5K' },
        { label: 'Views', value: '100-20K' },
        { label: 'Shares', value: '50-5K' }
      ],
      rate: '$0.99',
      per: '1k',
      min: '50',
      max: '10K',
      popular: false
    },
    { 
      name: 'Instagram', 
      icon: <Instagram size={24} />, 
      color: 'from-pink-500 to-purple-600',
      bgColor: 'bg-pink-500/10',
      textColor: 'text-pink-500',
      features: [
        { label: 'Followers', value: '50-50K' },
        { label: 'Likes', value: '50-50K' },
        { label: 'Views', value: '100-100K' },
        { label: 'Stories', value: '50-25K' }
      ],
      rate: '$0.99',
      per: '1k',
      min: '50',
      max: '50K',
      popular: true
    },
    { 
      name: 'TikTok', 
      icon: <Music2 size={24} />, 
      color: 'from-black to-gray-800',
      bgColor: 'bg-gray-800/10',
      textColor: 'text-gray-900 dark:text-gray-100',
      features: [
        { label: 'Followers', value: '100-100K' },
        { label: 'Likes', value: '100-100K' },
        { label: 'Views', value: '200-500K' },
        { label: 'Comments', value: '50-25K' }
      ],
      rate: '$1.49',
      per: '1k',
      min: '100',
      max: '100K',
      popular: false
    },
    { 
      name: 'YouTube', 
      icon: <Youtube size={24} />, 
      color: 'from-red-500 to-red-700',
      bgColor: 'bg-red-500/10',
      textColor: 'text-red-500',
      features: [
        { label: 'Subscribers', value: '50-25K' },
        { label: 'Watch Hours', value: '100-10K' },
        { label: 'Likes', value: '50-50K' },
        { label: 'Views', value: '100-500K' }
      ],
      rate: '$2.99',
      per: '1k',
      min: '50',
      max: '25K',
      popular: true
    },
    { 
      name: 'Facebook', 
      icon: <Facebook size={24} />, 
      color: 'from-blue-600 to-blue-800',
      bgColor: 'bg-blue-600/10',
      textColor: 'text-blue-600',
      features: [
        { label: 'Page Likes', value: '100-100K' },
        { label: 'Post Reactions', value: '50-50K' },
        { label: 'Followers', value: '100-100K' },
        { label: 'Views', value: '200-500K' }
      ],
      rate: '$0.79',
      per: '1k',
      min: '100',
      max: '100K',
      popular: false
    },
    { 
      name: 'Twitter (X)', 
      icon: <Twitter size={24} />, 
      color: 'from-blue-400 to-blue-500',
      bgColor: 'bg-blue-400/10',
      textColor: 'text-blue-400',
      features: [
        { label: 'Followers', value: '50-50K' },
        { label: 'Retweets', value: '50-25K' },
        { label: 'Likes', value: '50-50K' },
        { label: 'Impressions', value: '100-500K' }
      ],
      rate: '$0.89',
      per: '1k',
      min: '50',
      max: '50K',
      popular: false
    },
    { 
      name: 'Telegram', 
      icon: <Send size={24} />, 
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-500',
      features: [
        { label: 'Channel Members', value: '100-200K' },
        { label: 'Post Views', value: '100-500K' },
        { label: 'Reactions', value: '50-25K' }
      ],
      rate: '$0.59',
      per: '1k',
      min: '100',
      max: '200K',
      popular: false
    },
    { 
      name: 'LinkedIn', 
      icon: <Linkedin size={24} />, 
      color: 'from-blue-700 to-blue-900',
      bgColor: 'bg-blue-700/10',
      textColor: 'text-blue-700',
      features: [
        { label: 'Profile Followers', value: '50-10K' },
        { label: 'Post Likes', value: '50-10K' },
        { label: 'Connections', value: '50-10K' }
      ],
      rate: '$1.99',
      per: '1k',
      min: '50',
      max: '10K',
      popular: false
    },
    { 
      name: 'Pinterest', 
      icon: <Pin size={24} />, 
      color: 'from-red-600 to-red-800',
      bgColor: 'bg-red-600/10',
      textColor: 'text-red-600',
      features: [
        { label: 'Followers', value: '50-25K' },
        { label: 'Pins', value: '50-25K' },
        { label: 'Repins', value: '50-25K' }
      ],
      rate: '$0.69',
      per: '1k',
      min: '50',
      max: '25K',
      popular: false
    },
    { 
      name: 'Spotify', 
      icon: <HeadphonesIcon size={24} />, 
      color: 'from-green-500 to-green-700',
      bgColor: 'bg-green-500/10',
      textColor: 'text-green-500',
      features: [
        { label: 'Track Plays', value: '100-10K' },
        { label: 'Artist Followers', value: '50-10K' },
        { label: 'Listeners', value: '100-10K' }
      ],
      rate: '$3.99',
      per: '1k',
      min: '100',
      max: '10K',
      popular: false
    }
  ];

  // STEPS DATA
  const steps = [
    {
      step: "01",
      title: "Register Account",
      desc: "Create your free account in 30 seconds. No credit card required.",
      icon: <Users />,
      color: "blue"
    },
    {
      step: "02",
      title: "Add Funds",
      desc: "Secure payments via Crypto, PayPal, USDT, or Bank Transfer.",
      icon: <Wallet />,
      color: "purple"
    },
    {
      step: "03",
      title: "Place Order",
      desc: "Select service, enter link, and watch your metrics explode.",
      icon: <Zap />,
      color: "green"
    }
  ];

  // TESTIMONIALS
  const testimonials = [
    {
      name: 'Alex Morgan',
      handle: '@alexmorgan',
      avatar: 'AM',
      content: 'Best SMM panel I\'ve used. Orders start in seconds and support is 24/7. Increased engagement by 300%.',
      rating: 5,
      platform: 'Instagram'
    },
    {
      name: 'Sarah Chen',
      handle: '@sarahchen',
      avatar: 'SC',
      content: 'DzD Marketing is a game changer. Cheapest rates for TikTok and delivery is instant. Highly recommend!',
      rating: 5,
      platform: 'TikTok'
    },
    {
      name: 'Marcus Williams',
      handle: '@marcusw',
      avatar: 'MW',
      content: 'Been using for 6 months. API is rock solid, balance updates instantly, and customer service actually responds.',
      rating: 5,
      platform: 'YouTube'
    },
    {
      name: 'Priya Patel',
      handle: '@priyap',
      avatar: 'PP',
      content: 'Switched from another panel and saved 40%. Dashboard is clean and orders are processed immediately.',
      rating: 5,
      platform: 'Instagram'
    }
  ];

  // Responsive slides per view (for dots)
  const [slidesPerView, setSlidesPerView] = useState(1);
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSlidesPerView(4);
      } else if (window.innerWidth >= 768) {
        setSlidesPerView(2.5);
      } else {
        setSlidesPerView(1.2);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Scroll functions (page‑based)
  const nextSlide = () => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      container.scrollBy({ left: container.clientWidth, behavior: 'smooth' });
    }
  };

  const prevSlide = () => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      container.scrollBy({ left: -container.clientWidth, behavior: 'smooth' });
    }
  };

  // Update currentSlide based on scroll position
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollLeft = container.scrollLeft;
      const page = Math.round(scrollLeft / container.clientWidth);
      setCurrentSlide(Math.min(page, services.length - 1));
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [services.length]);

  // Autoplay for services slider
  useEffect(() => {
    if (!autoplay) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, [autoplay]);

  // Go to specific slide (dot click)
  const goToSlide = (index: number) => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      container.scrollTo({ left: index * container.clientWidth, behavior: 'smooth' });
      setCurrentSlide(index);
    }
  };

  // Handle button clicks based on auth state
  const handleViewServices = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      onSignupClick?.();
    }
  };

  const handleCreateAccount = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      onSignupClick?.();
    }
  };

  const handleViewRates = () => {
    if (user) {
      navigate('/services');
    } else {
      onSignupClick?.();
    }
  };

  const handleSupportPage = () => {
    if (user) {
      navigate('/support');
    } else {
      onSignupClick?.();
    }
  };

  const handleServiceClick = (serviceName: string) => {
    if (!user) {
      onSignupClick?.();
      return;
    }
    if (serviceName === 'WhatsApp') {
      navigate('/wa-boost');
    } else {
      navigate('/dashboard/services');
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-[#020617] min-h-screen selection:bg-blue-600/30">
{/* ========== HERO SECTION ========== */}
<section className="hero pt-20 sm:pt-32 pb-12 sm:pb-16 lg:pt-40 lg:pb-28 overflow-hidden">
  <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
    <div className="flex flex-col items-center text-center">
      <RevealSection>
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-[#F0F0F0] dark:bg-white/5 border border-[#E5E5E5] dark:border-white/10 px-3 py-1 sm:px-4 sm:py-1.5 rounded-full mb-3 sm:mb-6 shadow-[inset_0_1px_0_#FFFFFF]">
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-[#22C55E] rounded-full animate-pulse"></span>
          <span className="text-[10px] sm:text-[13px] text-[#666666] dark:text-slate-400 font-medium">
            v2.0 — Now with api controller
          </span>
        </div>
        
        {/* Headline */}
        <h1 className="text-[26px] sm:text-[42px] md:text-[56px] lg:text-[76px] font-extrabold text-slate-900 dark:text-white leading-[1.15] sm:leading-[1.02] tracking-[-0.02em] sm:tracking-[-0.045em] max-w-[820px] mx-auto mb-3 sm:mb-6 px-4 sm:px-0">
          The SMM panel platform built for{' '}
          <span className="bg-blue-600 text-white px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md sm:rounded-lg inline-block leading-[1]">
            trust
          </span>
        </h1>
        
        {/* Subtitle */}
        <p className="text-[15px] sm:text-[16px] md:text-[19px] text-[#666666] dark:text-slate-400 max-w-[520px] mx-auto mb-4 sm:mb-10 font-normal leading-[1.6] sm:leading-[1.75] px-4 sm:px-0">
          Stop waiting for results. DZD-Marketing delivers instant orders across all major platforms so your team scales, not waits.
        </p>
        
        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center mb-8 sm:mb-16 px-4 sm:px-0 w-full max-w-[340px] sm:max-w-none mx-auto">
          <button 
            onClick={handleViewServices}
            className="inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3 sm:py-3.5 bg-blue-600 text-white font-semibold text-[14px] sm:text-[15px] rounded-[10px] transition-all hover:-translate-y-1 hover:shadow-[4px_4px_0px_#1e40af] active:translate-y-0 active:shadow-[1px_1px_0px_#1e40af] w-full sm:w-auto"
          >
            Get started
            <ArrowRight size={14} className="sm:w-4 sm:h-4" />
          </button>
          <button
            onClick={handleServicesPage}
            className="inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3 sm:py-3.5 bg-transparent text-slate-900 dark:text-white font-semibold text-[14px] sm:text-[15px] rounded-[10px] border border-[#E5E5E5] dark:border-white/10 transition-all hover:-translate-y-1 hover:shadow-[4px_4px_0px_#111111] hover:border-[#111111] w-full sm:w-auto"
          >
            Our services
          </button>
        </div>
      </RevealSection>

      {/* Dashboard Mockup - Mobile Optimized */}
      <RevealSection className="w-full max-w-[1060px] mx-auto px-2 sm:px-0">
        <div className="bg-[#F0F0F0] dark:bg-[#0a0f1c] border border-[#E5E5E5] dark:border-white/10 rounded-[12px] sm:rounded-[16px] overflow-hidden shadow-[0_20px_60px_-10px_rgba(0,0,0,0.08)]">
          {/* Toolbar */}
          <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-[#E5E5E5] dark:border-white/10">
            <div className="flex gap-1.5">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#E5E5E5]"></span>
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#E5E5E5]"></span>
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#E5E5E5]"></span>
            </div>
            <div className="flex gap-1 overflow-x-auto hide-scrollbar px-1">
              <span className="px-2 sm:px-3.5 py-1 text-[10px] sm:text-[12px] font-medium text-[#999999] bg-white dark:bg-[#0a0f1c] rounded-[4px] sm:rounded-[6px] border border-[#E5E5E5] dark:border-white/10 shadow-[0_1px_2px_rgba(0,0,0,0.04)] whitespace-nowrap">Overview</span>
              <span className="px-2 sm:px-3.5 py-1 text-[10px] sm:text-[12px] font-medium text-[#999999] whitespace-nowrap">Orders</span>
              <span className="px-2 sm:px-3.5 py-1 text-[10px] sm:text-[12px] font-medium text-[#999999] whitespace-nowrap">Services</span>
              <span className="px-2 sm:px-3.5 py-1 text-[10px] sm:text-[12px] font-medium text-[#999999] whitespace-nowrap">Balance</span>
            </div>
            <div className="w-8 sm:w-20"></div>
          </div>
          
          {/* Dashboard Body */}
          <div className="p-3 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4">
            {/* Stat Cards - SMM Panel Data */}
            <div className="bg-white dark:bg-[#0a0f1c] border border-[#EEEEEE] dark:border-white/10 rounded-[10px] sm:rounded-[12px] p-3 sm:p-5 shadow-[inset_0_1px_0_#FFFFFF]">
              <div className="text-[10px] sm:text-[12px] font-medium text-[#999999] uppercase tracking-[0.04em] mb-1 sm:mb-2">Total Orders</div>
              <div className="text-[20px] sm:text-[28px] font-extrabold text-slate-900 dark:text-white tracking-[-0.03em]">1.2M+</div>
              <div className="inline-flex items-center gap-1 text-[10px] sm:text-[12px] font-semibold text-[#22C55E] mt-1">
                <TrendingUp size={10} className="sm:w-3 sm:h-3" /> +18.2%
              </div>
            </div>
            
            <div className="bg-white dark:bg-[#0a0f1c] border border-[#EEEEEE] dark:border-white/10 rounded-[10px] sm:rounded-[12px] p-3 sm:p-5 shadow-[inset_0_1px_0_#FFFFFF]">
              <div className="text-[10px] sm:text-[12px] font-medium text-[#999999] uppercase tracking-[0.04em] mb-1 sm:mb-2">Active Orders</div>
              <div className="text-[20px] sm:text-[28px] font-extrabold text-slate-900 dark:text-white tracking-[-0.03em]">48,291</div>
              <div className="inline-flex items-center gap-1 text-[10px] sm:text-[12px] font-semibold text-[#22C55E] mt-1">
                <TrendingUp size={10} className="sm:w-3 sm:h-3" /> +7.4%
              </div>
            </div>
            
            <div className="bg-white dark:bg-[#0a0f1c] border border-[#EEEEEE] dark:border-white/10 rounded-[10px] sm:rounded-[12px] p-3 sm:p-5 shadow-[inset_0_1px_0_#FFFFFF]">
              <div className="text-[10px] sm:text-[12px] font-medium text-[#999999] uppercase tracking-[0.04em] mb-1 sm:mb-2">Avg. Delivery</div>
              <div className="text-[20px] sm:text-[28px] font-extrabold text-slate-900 dark:text-white tracking-[-0.03em]">2.4s</div>
              <div className="inline-flex items-center gap-1 text-[10px] sm:text-[12px] font-semibold text-[#22C55E] mt-1">
                <TrendingUp size={10} className="sm:w-3 sm:h-3" /> -23.5%
              </div>
            </div>
            
            {/* Data Table - SMM Panel Orders */}
            <div className="col-span-1 md:col-span-3 bg-white dark:bg-[#0a0f1c] border border-[#EEEEEE] dark:border-white/10 rounded-[10px] sm:rounded-[12px] overflow-hidden">
              <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-4 border-b border-[#EEEEEE] dark:border-white/10">
                <span className="text-[12px] sm:text-[14px] font-semibold text-slate-900 dark:text-white">Recent Orders</span>
                <span className="text-[10px] sm:text-[12px] font-medium text-[#999999] border border-[#E5E5E5] dark:border-white/10 px-2 sm:px-3 py-0.5 sm:py-1 rounded-[4px] sm:rounded-[6px] whitespace-nowrap">All services ▾</span>
              </div>
              
              {/* Mobile Card View */}
              <div className="sm:hidden divide-y divide-[#EEEEEE] dark:divide-white/10">
                {/* Row 1 - Instagram */}
                <div className="p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 font-semibold text-[13px] text-slate-800 dark:text-white">
                      <span className="w-5 h-5 rounded-md bg-pink-500/10 text-pink-500 flex items-center justify-center text-[10px] font-bold">
                        <Instagram size={10} />
                      </span>
                      Instagram
                    </div>
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DCFCE7] text-[#166534]">Active</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#999999]">
                    <span>1,240 Likes</span>
                    <span>·</span>
                    <span>2.3s</span>
                    <span>·</span>
                    <span>LKR 158.92</span>
                  </div>
                </div>
                
                {/* Row 2 - TikTok */}
                <div className="p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 font-semibold text-[13px] text-slate-800 dark:text-white">
                      <span className="w-5 h-5 rounded-md bg-black/10 text-black dark:text-white flex items-center justify-center text-[10px] font-bold">
                        <Music2 size={10} />
                      </span>
                      TikTok
                    </div>
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEF3C7] text-[#92400E]">Pending</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#999999]">
                    <span>3,500 Views</span>
                    <span>·</span>
                    <span>5.1s</span>
                    <span>·</span>
                    <span>LKR 205.97</span>
                  </div>
                </div>
                
                {/* Row 3 - YouTube */}
                <div className="p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 font-semibold text-[13px] text-slate-800 dark:text-white">
                      <span className="w-5 h-5 rounded-md bg-red-500/10 text-red-500 flex items-center justify-center text-[10px] font-bold">
                        <Youtube size={10} />
                      </span>
                      YouTube
                    </div>
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DCFCE7] text-[#166534]">Active</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#999999]">
                    <span>2,100 Views</span>
                    <span>·</span>
                    <span>1.8s</span>
                    <span>·</span>
                    <span>LKR 1250.00</span>
                  </div>
                </div>
              </div>
              
              {/* Desktop Table View */}
              <div className="hidden sm:block">
                <div className="grid grid-cols-5 px-5 py-2.5 text-[11px] font-semibold text-[#999999] uppercase tracking-[0.05em] bg-[rgba(0,0,0,0.015)]">
                  <div>Service</div>
                  <div>Quantity</div>
                  <div>Delivery</div>
                  <div>Price</div>
                  <div>Status</div>
                </div>
                <div className="divide-y divide-[#EEEEEE] dark:divide-white/10">
                  {/* Row 1 - Instagram */}
                  <div className="grid grid-cols-5 px-5 py-3 text-[13px] items-center">
                    <div className="flex items-center gap-2.5 font-semibold">
                      <span className="w-7 h-7 rounded-lg bg-pink-500/10 text-pink-500 flex items-center justify-center text-[13px] font-bold">
                        <Instagram size={14} />
                      </span>
                      Instagram Likes
                    </div>
                    <div className="tabular-nums">1,240</div>
                    <div>2.3s</div>
                    <div>LKR 158.92</div>
                    <div><span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#166534]">Active</span></div>
                  </div>
                  
                  {/* Row 2 - TikTok */}
                  <div className="grid grid-cols-5 px-5 py-3 text-[13px] items-center">
                    <div className="flex items-center gap-2.5 font-semibold">
                      <span className="w-7 h-7 rounded-lg bg-black/10 text-black dark:text-white flex items-center justify-center text-[13px] font-bold">
                        <Music2 size={14} />
                      </span>
                      TikTok Views
                    </div>
                    <div className="tabular-nums">3,500</div>
                    <div>5.1s</div>
                    <div>LKR 205.97</div>
                    <div><span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#92400E]">Pending</span></div>
                  </div>
                  
                  {/* Row 3 - YouTube */}
                  <div className="grid grid-cols-5 px-5 py-3 text-[13px] items-center">
                    <div className="flex items-center gap-2.5 font-semibold">
                      <span className="w-7 h-7 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center text-[13px] font-bold">
                        <Youtube size={14} />
                      </span>
                      YouTube Views
                    </div>
                    <div className="tabular-nums">2,100</div>
                    <div>1.8s</div>
                    <div>LKR 1250.00</div>
                    <div><span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#166534]">Active</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>
    </div>
  </div>
</section>

      {/* ========== LOGO TICKER SECTION ========== */}
      <section className="ticker-section py-12 border-y border-[#E5E5E5] dark:border-white/10 bg-[#F0F0F0] dark:bg-[#0a0f1c] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <p className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#999999] dark:text-slate-500">
              Trusted by forward-thinking teams at
            </p>
          </div>
          <div className="overflow-hidden">
            <div className="flex items-center gap-16 animate-ticker whitespace-nowrap">
              {/* Set 1 */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-500">
                    <Instagram size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">Instagram</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
                    <Youtube size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">YouTube</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-black/10 border border-black/20 dark:border-white/10 flex items-center justify-center text-black dark:text-white">
                    <Music2 size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">TikTok</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-600/20 flex items-center justify-center text-blue-600">
                    <Facebook size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">Facebook</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-400/10 border border-blue-400/20 flex items-center justify-center text-blue-400">
                    <Twitter size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">Twitter (X)</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-500">
                    <MessageCircle size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">WhatsApp</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              {/* Set 2 - Duplicate */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-500">
                    <Instagram size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">Instagram</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
                    <Youtube size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">YouTube</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-black/10 border border-black/20 dark:border-white/10 flex items-center justify-center text-black dark:text-white">
                    <Music2 size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">TikTok</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-600/20 flex items-center justify-center text-blue-600">
                    <Facebook size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">Facebook</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-400/10 border border-blue-400/20 flex items-center justify-center text-blue-400">
                    <Twitter size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">Twitter (X)</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-500">
                    <MessageCircle size={16} />
                  </div>
                  <span className="text-[17px] font-bold tracking-[-0.03em] text-[#666666] dark:text-slate-400">WhatsApp</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BBFB5] opacity-50"></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========== 3D PHONE CAROUSEL ========== */}
      <section className="carousel-section py-20 lg:py-32 bg-[#F0F0F0] dark:bg-[#0a0f1c] border-y border-[#E5E5E5] dark:border-white/10 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
<div className="text-center mb-12">
  <div className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-[11px] tracking-[0.14em] uppercase bg-blue-600/10 dark:bg-blue-500/10 border border-blue-600/20 dark:border-blue-500/20 px-4 py-1.5 rounded-full mb-4">
    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400"></span>
    Services Overview
  </div>
  <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white tracking-[-0.03em] leading-tight">
    Explore our <br className="sm:hidden" />
    <span className="italic font-serif text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">platform services</span>
  </h2>
  <p className="text-slate-600 dark:text-slate-400 text-lg max-w-2xl mx-auto mt-4 font-medium">
    Browse through our complete range of social media marketing services. From Instagram to TikTok, we've got everything you need to grow your online presence.
  </p>
</div>

<div className="carousel-stage" id="carouselStage" ref={carouselStageRef}>
  <div className="carousel-track" id="carouselTrack">
    {/* Phone 1 */}
    <div className="phone-card" data-pos="left2" data-index="0">
      <div className="phone-shell">
        <div className="phone-screen">
          <img 
            src="https://res.cloudinary.com/dbn1nlna6/image/upload/v1779380554/screen1_wnevqt.png" 
            alt="App screen 1"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
      </div>
    </div>

    {/* Phone 2 */}
    <div className="phone-card" data-pos="left1" data-index="1">
      <div className="phone-shell">
        <div className="phone-screen">
          <img 
            src="https://res.cloudinary.com/dbn1nlna6/image/upload/v1779380554/screen3_fn7j0g.png" 
            alt="App screen 2"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
      </div>
    </div>

    {/* Phone 3 - Center */}
    <div className="phone-card" data-pos="center" data-index="2">
      <div className="phone-shell">
        <div className="phone-screen">
          <img 
            src="https://res.cloudinary.com/dbn1nlna6/image/upload/v1779380555/screen2_wlqzn0.png" 
            alt="App screen 3"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
      </div>
    </div>

    {/* Phone 4 */}
    <div className="phone-card" data-pos="right1" data-index="3">
      <div className="phone-shell">
        <div className="phone-screen">
          <img 
            src="/screen4.png" 
            alt="App screen 4"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
      </div>
    </div>

    
    {/* Phone 5 */}
    <div className="phone-card" data-pos="right2" data-index="4">
      <div className="phone-shell">
        <div className="phone-screen">
          <img 
            src="/screen5.png" 
            alt="App screen 5"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
      </div>
    </div>

    {/* Phone 6 */}
    <div className="phone-card" data-pos="hidden-left" data-index="5">
      <div className="phone-shell">
        <div className="phone-screen">
          <img 
            src="/screen6.png" 
            alt="App screen 6"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
      </div>
    </div>

    {/* Phone 7 */}
    <div className="phone-card" data-pos="hidden-right" data-index="6">
      <div className="phone-shell">
        <div className="phone-screen">
          <img 
            src="/screen7.png" 
            alt="App screen 7"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
      </div>
    </div>
  </div>
</div>

          <div className="carousel-controls">
            <button className="carousel-btn" id="carouselPrev" aria-label="Previous">
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="carousel-dots" id="carouselDots"></div>
            <button className="carousel-btn" id="carouselNext" aria-label="Next">
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* ========== HOW IT WORKS ========== */}
      <section className="py-16 lg:py-24 bg-slate-50 dark:bg-[#050b1a] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-12 lg:mb-16">
            <RevealSection>
              <div className="text-blue-500 font-black uppercase tracking-[0.4em] text-[8px] lg:text-[9px] mb-3 lg:mb-4 flex items-center justify-center gap-2">
                <Zap size={12} className="fill-blue-500" /> SIMPLE 3-STEP PROCESS
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white mb-3 lg:mb-4 tracking-tighter">
                Start Growing in <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">Seconds</span>
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm md:text-base max-w-2xl mx-auto font-medium px-4">
                Simple three-step process to skyrocket your social media presence.
              </p>
            </RevealSection>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-8">
            {steps.map((s, i) => (
              <RevealSection key={i}>
                <div className="relative p-6 lg:p-8 bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/5 shadow-sm group hover:border-blue-500 transition-all hover:-translate-y-1 lg:hover:-translate-y-2 duration-300 h-full flex flex-col">
                  <div className="absolute top-4 lg:top-6 right-4 lg:right-6 text-2xl lg:text-3xl font-black text-slate-100 dark:text-white/5 group-hover:text-blue-500/20 transition-colors">{s.step}</div>
                  <div className={`w-12 h-12 lg:w-14 lg:h-14 bg-${s.color}-600 rounded-xl lg:rounded-2xl flex items-center justify-center text-white mb-4 lg:mb-6 shadow-xl shadow-${s.color}-600/20 group-hover:scale-110 transition-transform`}>
                    {React.cloneElement(s.icon as React.ReactElement<any>, { size: typeof window !== 'undefined' && window.innerWidth >= 1024 ? 28 : 24 })}
                  </div>
                  <h4 className="text-lg lg:text-xl font-black text-slate-900 dark:text-white mb-2 lg:mb-3 tracking-tight">{s.title}</h4>
                  <p className="text-slate-500 dark:text-slate-400 text-xs lg:text-sm font-medium leading-relaxed flex-1">{s.desc}</p>
                </div>
              </RevealSection>
            ))}
          </div>
        </div>
      </section>

{/* ========== TESTIMONIALS SECTION ========== */}
<section className="testimonials-section py-20 lg:py-32 bg-white dark:bg-[#020617] relative overflow-hidden">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="text-center max-w-2xl mx-auto mb-16">
      <RevealSection>
        <div className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-[11px] tracking-[0.14em] uppercase bg-blue-600/10 dark:bg-blue-500/10 border border-blue-600/20 dark:border-blue-500/20 px-4 py-1.5 rounded-full mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400"></span>
          Customer Stories
        </div>
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white tracking-[-0.03em] leading-tight">
          Teams that <span className="italic font-serif text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">trust</span> DZD-Marketing
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg max-w-2xl mx-auto mt-4 font-medium">
          Don't take our word for it — here's what real SMM resellers and agency owners say after using our panel.
        </p>
      </RevealSection>
    </div>

    <div className="testimonials-grid grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Tall Card 1 */}
      <RevealSection className="md:col-span-1 md:row-span-2">
        <div className="bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-2xl p-8 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 duration-300 h-full flex flex-col">
          <div className="flex gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-blue-600 dark:text-blue-400 text-lg">★</span>
            ))}
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-[15px] leading-relaxed mb-6 flex-1 italic">
            "We were using 3 different SMM panels before switching to DZD. Now we handle all Instagram, TikTok, and YouTube orders from one dashboard. The API integration is flawless — orders start processing in under 2 seconds. Our profit margins increased by 40%."
          </p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-blue-600/20 dark:border-blue-500/20 flex items-center justify-center font-bold text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-500/10 text-sm">
              AK
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white text-sm">Alex Kovacs</div>
              <div className="text-slate-500 dark:text-slate-500 text-xs">Agency Owner · SocialBoost</div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Card 2 */}
      <RevealSection className="md:col-span-1">
        <div className="bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-2xl p-8 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 duration-300 h-full flex flex-col">
          <div className="flex gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-blue-600 dark:text-blue-400 text-lg">★</span>
            ))}
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-[15px] leading-relaxed mb-6 flex-1 italic">
            "The WhatsApp booster service is a game changer. We've been getting 10x more engagement on our client campaigns. Delivery is instant and the quality is unmatched."
          </p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-blue-600/20 dark:border-blue-500/20 flex items-center justify-center font-bold text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-500/10 text-sm">
              NJ
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white text-sm">Nina Joshi</div>
              <div className="text-slate-500 dark:text-slate-500 text-xs">Social Media Manager · Vanta Labs</div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Card 3 */}
      <RevealSection className="md:col-span-1">
        <div className="bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-2xl p-8 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 duration-300 h-full flex flex-col">
          <div className="flex gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-blue-600 dark:text-blue-400 text-lg">★</span>
            ))}
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-[15px] leading-relaxed mb-6 flex-1 italic">
            "I've been reselling SMM services for 3 years. DZD is the only panel that never delays orders. The balance updates instantly and their support team is available 24/7. Highly recommend."
          </p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-blue-600/20 dark:border-blue-500/20 flex items-center justify-center font-bold text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-500/10 text-sm">
              TP
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white text-sm">Tom Park</div>
              <div className="text-slate-500 dark:text-slate-500 text-xs">Reseller · Pulsar HQ</div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Card 4 */}
      <RevealSection className="md:col-span-1">
        <div className="bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-2xl p-8 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 duration-300 h-full flex flex-col">
          <div className="flex gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-blue-600 dark:text-blue-400 text-lg">★</span>
            ))}
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-[15px] leading-relaxed mb-6 flex-1 italic">
            "We run a TikTok agency with 50+ clients. DZD-Marketing delivers consistently high-quality views and likes. Our clients are always satisfied. The pricing is the best in the market."
          </p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-blue-600/20 dark:border-blue-500/20 flex items-center justify-center font-bold text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-500/10 text-sm">
              RW
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white text-sm">Rahul W.</div>
              <div className="text-slate-500 dark:text-slate-500 text-xs">Founder · ViralGrowth</div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Card 5 */}
      <RevealSection className="md:col-span-1">
        <div className="bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-2xl p-8 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 duration-300 h-full flex flex-col">
          <div className="flex gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-blue-600 dark:text-blue-400 text-lg">★</span>
            ))}
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-[15px] leading-relaxed mb-6 flex-1 italic">
            "I've been using DZD for my YouTube channel growth. 10K subscribers in 2 months. The service is legit and their support team is responsive. Best decision I made for my channel."
          </p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-blue-600/20 dark:border-blue-500/20 flex items-center justify-center font-bold text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-500/10 text-sm">
              ML
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white text-sm">Mike L.</div>
              <div className="text-slate-500 dark:text-slate-500 text-xs">Content Creator · YouTube</div>
            </div>
          </div>
        </div>
      </RevealSection>
    </div>
  </div>
</section>

{/* ========== FAQ SECTION ========== */}
<section className="faq py-20 lg:py-32 bg-slate-50 dark:bg-[#050b1a] relative overflow-hidden">
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="text-center max-w-2xl mx-auto mb-12">
      <RevealSection>
        <div className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-[13px] tracking-[0.06em] uppercase bg-blue-600/10 dark:bg-blue-500/10 border border-blue-600/20 dark:border-blue-500/20 px-4 py-1.5 rounded-full mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400"></span>
          FAQ
        </div>
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tighter leading-tight">
          Common questions, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">straight answers</span>
        </h2>
      </RevealSection>
    </div>

    <div className="flex justify-end gap-3 mb-6">
      <RevealSection>
        <button 
          onClick={() => {
            const items = document.querySelectorAll('.faq-item');
            items.forEach(item => {
              item.classList.add('open');
              const answer = item.querySelector('.faq-answer');
              if (answer) {
                answer.style.maxHeight = answer.scrollHeight + 'px';
              }
              const icon = item.querySelector('.faq-icon');
              if (icon) {
                icon.style.transform = 'rotate(45deg)';
                icon.style.background = 'rgba(59, 130, 246, 0.1)';
                icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
              }
            });
          }}
          className="px-4 py-2 text-[13px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          Expand All
        </button>
        <button 
          onClick={() => {
            const items = document.querySelectorAll('.faq-item');
            items.forEach(item => {
              item.classList.remove('open');
              const answer = item.querySelector('.faq-answer');
              if (answer) {
                answer.style.maxHeight = '0';
              }
              const icon = item.querySelector('.faq-icon');
              if (icon) {
                icon.style.transform = 'rotate(0deg)';
                icon.style.background = 'white';
                icon.style.borderColor = 'rgba(0,0,0,0.1)';
              }
            });
          }}
          className="px-4 py-2 text-[13px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          Collapse All
        </button>
      </RevealSection>
    </div>

    <div className="flex flex-col gap-3">
      {/* FAQ Item 1 */}
      <RevealSection>
        <div className="faq-item bg-slate-100 dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden transition-colors duration-300">
          <button 
            onClick={(e) => {
              const item = e.currentTarget.closest('.faq-item');
              if (item) {
                const isOpen = item.classList.contains('open');
                if (isOpen) {
                  item.classList.remove('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = '0';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                    icon.style.background = 'white';
                    icon.style.borderColor = 'rgba(0,0,0,0.1)';
                  }
                } else {
                  item.classList.add('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(45deg)';
                    icon.style.background = 'rgba(59, 130, 246, 0.1)';
                    icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
                  }
                }
              }
            }}
            className="faq-question flex items-center justify-between w-full px-6 py-4 text-left bg-transparent border-none font-semibold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            What social media platforms do you support?
            <span className="faq-icon w-7 h-7 flex-shrink-0 bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center transition-transform duration-300">
              <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-900 dark:text-white"/>
              </svg>
            </span>
          </button>
          <div className="faq-answer max-h-0 overflow-hidden transition-all duration-400" style={{transition: 'max-height 0.4s ease'}}>
            <div className="faq-answer-inner px-6 pb-4 text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">
              We support all major social media platforms including Instagram, TikTok, YouTube, Facebook, Twitter (X), WhatsApp, Telegram, LinkedIn, Pinterest, and Spotify. Each platform offers multiple services like followers, likes, views, and engagement metrics.
            </div>
          </div>
        </div>
      </RevealSection>

      {/* FAQ Item 2 */}
      <RevealSection>
        <div className="faq-item bg-slate-100 dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden transition-colors duration-300">
          <button 
            onClick={(e) => {
              const item = e.currentTarget.closest('.faq-item');
              if (item) {
                const isOpen = item.classList.contains('open');
                if (isOpen) {
                  item.classList.remove('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = '0';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                    icon.style.background = 'white';
                    icon.style.borderColor = 'rgba(0,0,0,0.1)';
                  }
                } else {
                  item.classList.add('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(45deg)';
                    icon.style.background = 'rgba(59, 130, 246, 0.1)';
                    icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
                  }
                }
              }
            }}
            className="faq-question flex items-center justify-between w-full px-6 py-4 text-left bg-transparent border-none font-semibold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            How fast do orders get delivered?
            <span className="faq-icon w-7 h-7 flex-shrink-0 bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center transition-transform duration-300">
              <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-900 dark:text-white"/>
              </svg>
            </span>
          </button>
          <div className="faq-answer max-h-0 overflow-hidden transition-all duration-400" style={{transition: 'max-height 0.4s ease'}}>
            <div className="faq-answer-inner px-6 pb-4 text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Orders start processing within seconds of placement. Average delivery time is under 5 seconds for most services. We use automated systems to ensure instant delivery and real-time order tracking.
            </div>
          </div>
        </div>
      </RevealSection>

      {/* FAQ Item 3 */}
      <RevealSection>
        <div className="faq-item bg-slate-100 dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden transition-colors duration-300">
          <button 
            onClick={(e) => {
              const item = e.currentTarget.closest('.faq-item');
              if (item) {
                const isOpen = item.classList.contains('open');
                if (isOpen) {
                  item.classList.remove('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = '0';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                    icon.style.background = 'white';
                    icon.style.borderColor = 'rgba(0,0,0,0.1)';
                  }
                } else {
                  item.classList.add('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(45deg)';
                    icon.style.background = 'rgba(59, 130, 246, 0.1)';
                    icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
                  }
                }
              }
            }}
            className="faq-question flex items-center justify-between w-full px-6 py-4 text-left bg-transparent border-none font-semibold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            What payment methods do you accept?
            <span className="faq-icon w-7 h-7 flex-shrink-0 bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center transition-transform duration-300">
              <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-900 dark:text-white"/>
              </svg>
            </span>
          </button>
          <div className="faq-answer max-h-0 overflow-hidden transition-all duration-400" style={{transition: 'max-height 0.4s ease'}}>
            <div className="faq-answer-inner px-6 pb-4 text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">
              We currently accept Bank Transfer as our primary payment method. Our team will provide you with bank account details to complete your payment manually. Once payment is confirmed, your account balance will be updated within 24 hours.
            </div>
          </div>
        </div>
      </RevealSection>

      {/* FAQ Item 4 */}
      <RevealSection>
        <div className="faq-item bg-slate-100 dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden transition-colors duration-300">
          <button 
            onClick={(e) => {
              const item = e.currentTarget.closest('.faq-item');
              if (item) {
                const isOpen = item.classList.contains('open');
                if (isOpen) {
                  item.classList.remove('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = '0';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                    icon.style.background = 'white';
                    icon.style.borderColor = 'rgba(0,0,0,0.1)';
                  }
                } else {
                  item.classList.add('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(45deg)';
                    icon.style.background = 'rgba(59, 130, 246, 0.1)';
                    icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
                  }
                }
              }
            }}
            className="faq-question flex items-center justify-between w-full px-6 py-4 text-left bg-transparent border-none font-semibold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Is there a minimum order amount?
            <span className="faq-icon w-7 h-7 flex-shrink-0 bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center transition-transform duration-300">
              <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-900 dark:text-white"/>
              </svg>
            </span>
          </button>
          <div className="faq-answer max-h-0 overflow-hidden transition-all duration-400" style={{transition: 'max-height 0.4s ease'}}>
            <div className="faq-answer-inner px-6 pb-4 text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Minimum order amounts vary by service. Most services start from 50-100 units. For example, Instagram followers start from 50, while YouTube views start from 100. Check each service card for specific minimum and maximum limits.
            </div>
          </div>
        </div>
      </RevealSection>

      {/* FAQ Item 5 */}
      <RevealSection>
        <div className="faq-item bg-slate-100 dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden transition-colors duration-300">
          <button 
            onClick={(e) => {
              const item = e.currentTarget.closest('.faq-item');
              if (item) {
                const isOpen = item.classList.contains('open');
                if (isOpen) {
                  item.classList.remove('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = '0';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                    icon.style.background = 'white';
                    icon.style.borderColor = 'rgba(0,0,0,0.1)';
                  }
                } else {
                  item.classList.add('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(45deg)';
                    icon.style.background = 'rgba(59, 130, 246, 0.1)';
                    icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
                  }
                }
              }
            }}
            className="faq-question flex items-center justify-between w-full px-6 py-4 text-left bg-transparent border-none font-semibold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Do you offer API access for resellers?
            <span className="faq-icon w-7 h-7 flex-shrink-0 bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center transition-transform duration-300">
              <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-900 dark:text-white"/>
              </svg>
            </span>
          </button>
          <div className="faq-answer max-h-0 overflow-hidden transition-all duration-400" style={{transition: 'max-height 0.4s ease'}}>
            <div className="faq-answer-inner px-6 pb-4 text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">
              We are currently developing our API for resellers and agencies. It will be available soon and will support order placement, balance checking, and real-time order status tracking. Stay tuned for updates!
            </div>
          </div>
        </div>
      </RevealSection>

      {/* FAQ Item 6 */}
      <RevealSection>
        <div className="faq-item bg-slate-100 dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden transition-colors duration-300">
          <button 
            onClick={(e) => {
              const item = e.currentTarget.closest('.faq-item');
              if (item) {
                const isOpen = item.classList.contains('open');
                if (isOpen) {
                  item.classList.remove('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = '0';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                    icon.style.background = 'white';
                    icon.style.borderColor = 'rgba(0,0,0,0.1)';
                  }
                } else {
                  item.classList.add('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(45deg)';
                    icon.style.background = 'rgba(59, 130, 246, 0.1)';
                    icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
                  }
                }
              }
            }}
            className="faq-question flex items-center justify-between w-full px-6 py-4 text-left bg-transparent border-none font-semibold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            What if an order fails or gets stuck?
            <span className="faq-icon w-7 h-7 flex-shrink-0 bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center transition-transform duration-300">
              <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-900 dark:text-white"/>
              </svg>
            </span>
          </button>
          <div className="faq-answer max-h-0 overflow-hidden transition-all duration-400" style={{transition: 'max-height 0.4s ease'}}>
            <div className="faq-answer-inner px-6 pb-4 text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">
              We have a 100% guarantee policy. If any order fails or doesn't deliver as promised, we automatically refund the full amount to your balance. Our support team is available 24/7 to help resolve any issues. Customer satisfaction is our top priority.
            </div>
          </div>
        </div>
      </RevealSection>

      {/* FAQ Item 7 */}
      <RevealSection>
        <div className="faq-item bg-slate-100 dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden transition-colors duration-300">
          <button 
            onClick={(e) => {
              const item = e.currentTarget.closest('.faq-item');
              if (item) {
                const isOpen = item.classList.contains('open');
                if (isOpen) {
                  item.classList.remove('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = '0';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                    icon.style.background = 'white';
                    icon.style.borderColor = 'rgba(0,0,0,0.1)';
                  }
                } else {
                  item.classList.add('open');
                  const answer = item.querySelector('.faq-answer');
                  if (answer) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                  }
                  const icon = item.querySelector('.faq-icon');
                  if (icon) {
                    icon.style.transform = 'rotate(45deg)';
                    icon.style.background = 'rgba(59, 130, 246, 0.1)';
                    icon.style.borderColor = 'rgba(59, 130, 246, 0.2)';
                  }
                }
              }
            }}
            className="faq-question flex items-center justify-between w-full px-6 py-4 text-left bg-transparent border-none font-semibold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Can I cancel my account at any time?
            <span className="faq-icon w-7 h-7 flex-shrink-0 bg-white dark:bg-[#0a0f1c] border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center transition-transform duration-300">
              <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-900 dark:text-white"/>
              </svg>
            </span>
          </button>
          <div className="faq-answer max-h-0 overflow-hidden transition-all duration-400" style={{transition: 'max-height 0.4s ease'}}>
            <div className="faq-answer-inner px-6 pb-4 text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Yes, you can cancel your account at any time from your dashboard settings. There are no hidden fees or cancellation charges. Any remaining balance in your account will be refunded within 7 business days.
            </div>
          </div>
        </div>
      </RevealSection>
    </div>
  </div>
</section>

      {/* ========== FINAL CTA SECTION ========== */}
      <section className="py-16 lg:py-24 px-4 relative overflow-hidden">
        <RevealSection>
          <div className="max-w-6xl mx-auto bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl lg:rounded-[3rem] p-8 lg:p-16 text-center relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.2),transparent)]"></div>
            
            <div className="relative z-10 text-white">
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black mb-4 lg:mb-6 tracking-tighter leading-tight">
                Ready to Dominate <br className="hidden sm:block" />Social Media?
              </h2>
              <p className="text-white/80 text-sm sm:text-base md:text-lg mb-6 lg:mb-8 max-w-2xl mx-auto font-medium px-4">
                Join 50,000+ users who are scaling their accounts faster than ever before. Sign up for free today.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 lg:gap-4 justify-center px-4">
                <button 
                  onClick={handleCreateAccount}
                  className="bg-white text-blue-600 px-6 lg:px-8 py-3 lg:py-4 rounded-xl lg:rounded-2xl font-black text-xs lg:text-sm hover:scale-105 hover:shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-2 lg:gap-3"
                >
                  Create Free Account <ArrowRight size={14} className="lg:w-4 lg:h-4" />
                </button>
                <button 
                  onClick={() => navigate('/contact')}
                  className="bg-white/10 backdrop-blur-md text-white px-6 lg:px-8 py-3 lg:py-4 rounded-xl lg:rounded-2xl font-black text-xs lg:text-sm border border-white/20 hover:bg-white/20 transition-all flex items-center justify-center gap-2 lg:gap-3"
                >
                  <HeadphonesIcon size={14} className="lg:w-4 lg:h-4" /> Contact Sales
                </button>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

<style>{`
  .hide-scrollbar::-webkit-scrollbar {
    display: none;
  }

  /* ===== CAROUSEL STYLES ===== */
  .carousel-stage {
    position: relative;
    height: 620px;
    perspective: 1200px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    width: 100%;
  }

  .carousel-track {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .phone-card {
    position: absolute;
    transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    cursor: pointer;
    width: 240px;
    will-change: transform, opacity;
  }

  .phone-shell {
    background: #C8D4D2;
    border-radius: 32px;
    padding: 5px;
    box-shadow: 0 0 0 1px rgba(150,175,170,0.5), 0 24px 56px rgba(13,30,28,0.18), inset 0 1px 0 rgba(255,255,255,0.6);
    position: relative;
    transition: box-shadow 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .phone-screen {
    background: #E8F4F2;
    border-radius: 28px;
    overflow: hidden;
    aspect-ratio: 9/19.5;
  }

  .phone-content {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 12px;
  }

  .phone-topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  .phone-topbar-label {
    font-size: 8px;
    font-weight: 700;
    color: #0D1E1C;
    letter-spacing: -0.02em;
  }

  .phone-dot {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #1A7A6E;
  }

  .phone-hero {
    padding: 4px 8px 8px;
  }

  .phone-hero-title {
    font-size: 9px;
    font-weight: 700;
    color: #0D1E1C;
    line-height: 1.3;
    margin-bottom: 4px;
  }

  .phone-hero-sub {
    font-size: 6.5px;
    color: #6B8C88;
    line-height: 1.4;
  }

  .phone-btn {
    display: inline-block;
    margin-top: 6px;
    background: #1A7A6E;
    color: #fff;
    font-size: 6px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 100px;
  }

  .phone-cards {
    padding: 4px 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: 1;
  }

  .phone-card-item {
    background: #FFFFFF;
    border-radius: 8px;
    padding: 8px 10px;
    border: 1px solid rgba(13,30,28,0.08);
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .phone-card-icon {
    width: 22px;
    height: 22px;
    border-radius: 6px;
    background: rgba(26,122,110,0.08);
    border: 1px solid rgba(26,122,110,0.15);
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .phone-card-icon svg {
    width: 12px;
    height: 12px;
    color: #1A7A6E;
  }

  .phone-card-text {
    flex: 1;
  }

  .phone-card-title {
    height: 5px;
    background: rgba(13,30,28,0.08);
    border-radius: 2px;
    width: 60%;
    margin-bottom: 4px;
  }

  .phone-card-sub {
    height: 4px;
    background: #DFF0EE;
    border-radius: 2px;
    width: 80%;
  }

  .phone-card-val {
    font-size: 8px;
    font-weight: 700;
    color: #1A7A6E;
  }

  .phone-nav {
    margin-top: auto;
    padding: 6px 8px;
    display: flex;
    justify-content: space-around;
    border-top: 1px solid rgba(13,30,28,0.08);
    background: #F4FAFA;
  }

  .phone-nav-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .phone-nav-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #DFF0EE;
  }

  .phone-nav-dot.active {
    background: #1A7A6E;
  }

  .phone-nav-label {
    font-size: 4.5px;
    color: #6B8C88;
  }

  .phone-nav-label.active {
    color: #1A7A6E;
  }

  /* ===== CAROUSEL CONTROLS ===== */
  .carousel-controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
    width: 100%;
    margin-top: 48px;
  }

  .carousel-btn {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 1.5px solid rgba(26,122,110,0.15);
    background: #FFFFFF;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #1A7A6E;
    cursor: pointer;
    transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .carousel-btn:hover {
    background: #1A7A6E;
    color: #fff;
    border-color: #1A7A6E;
    transform: scale(1.05);
  }

  .carousel-dots {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .carousel-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgba(26,122,110,0.15);
    cursor: pointer;
    transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .carousel-dot.active {
    background: #1A7A6E;
    width: 24px;
    border-radius: 4px;
  }

  /* ===== TICKER ANIMATION ===== */
  @keyframes ticker {
    0% { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }

  .animate-ticker {
    animation: ticker 28s linear infinite;
  }

  .animate-ticker:hover {
    animation-play-state: paused;
  }

  /* ===== DARK MODE ADJUSTMENTS ===== */
  .dark .phone-shell {
    background: #1a1a1a;
    box-shadow: 0 0 0 1px rgba(255,255,255,0.1), 0 24px 56px rgba(0,0,0,0.3);
  }

  .dark .phone-screen {
    background: #0a0f1c;
  }

  .dark .phone-topbar-label {
    color: #fff;
  }

  .dark .phone-hero-title {
    color: #fff;
  }

  .dark .phone-hero-sub {
    color: #94a3b8;
  }

  .dark .phone-card-item {
    background: #0a0f1c;
    border-color: rgba(255,255,255,0.05);
  }

  .dark .phone-nav {
    background: #0a0f1c;
    border-color: rgba(255,255,255,0.05);
  }

  .dark .phone-nav-dot {
    background: rgba(255,255,255,0.05);
  }

  .dark .phone-nav-dot.active {
    background: #3b82f6;
  }

  .dark .phone-card-icon {
    background: rgba(59,130,246,0.1);
    border-color: rgba(59,130,246,0.2);
  }

  .dark .phone-card-icon svg {
    color: #3b82f6;
  }

  .dark .phone-dot {
    background: #3b82f6;
  }

  .dark .phone-btn {
    background: #3b82f6;
  }

  .dark .phone-card-val {
    color: #3b82f6;
  }

  .dark .phone-nav-label {
    color: #64748b;
  }

  .dark .phone-nav-label.active {
    color: #3b82f6;
  }

  /* ===== MOBILE RESPONSIVE ===== */
  @media (max-width: 1024px) {
    .carousel-stage {
      height: 520px;
    }
    .phone-card {
      width: 200px;
    }
  }

  @media (max-width: 768px) {
    /* ===== HERO SECTION MOBILE ===== */
    .hero {
      padding-top: 80px !important;
      padding-bottom: 40px !important;
    }
    
    .hero h1 {
      font-size: clamp(28px, 8vw, 42px) !important;
      line-height: 1.1;
      padding: 0 8px;
    }
    
    .hero p {
      font-size: 15px !important;
      max-width: 100% !important;
      padding: 0 16px;
    }
    
    .hero-actions {
      flex-direction: column;
      gap: 12px;
      width: 100%;
      max-width: 320px;
      margin: 0 auto 32px;
    }
    
    .hero-actions button {
      width: 100%;
      justify-content: center;
      padding: 12px 24px !important;
      font-size: 14px !important;
    }
    
    /* Dashboard mockup mobile */
    .dashboard-frame {
      border-radius: 12px;
      margin: 0;
    }
    
    .dashboard-toolbar {
      padding: 10px 14px;
      flex-wrap: wrap;
      gap: 6px;
    }
    
    .dashboard-toolbar-tabs {
      order: 3;
      width: 100%;
      justify-content: center;
      gap: 4px;
      overflow-x: auto;
      padding: 4px 0;
    }
    
    .dashboard-toolbar-tabs span {
      font-size: 10px !important;
      padding: 4px 10px !important;
      white-space: nowrap;
    }
    
    .dashboard-dots {
      display: none !important;
    }
    
    .dashboard-body {
      padding: 12px;
      grid-template-columns: 1fr !important;
      gap: 10px;
    }
    
    .dash-stat-card {
      padding: 14px !important;
      border-radius: 10px !important;
    }
    
    .dash-stat-value {
      font-size: 22px !important;
    }
    
    .dash-stat-label {
      font-size: 10px !important;
    }
    
    .dash-stat-change {
      font-size: 11px !important;
    }
    
    /* Data table mobile */
    .dashboard-table-area {
      border-radius: 10px !important;
    }
    
    .dash-table-header {
      padding: 10px 12px !important;
      flex-wrap: wrap;
      gap: 6px;
    }
    
    .dash-table-header span:first-child {
      font-size: 12px !important;
    }
    
    .dash-table-header .dash-filter {
      font-size: 10px !important;
      padding: 2px 8px !important;
    }
    
    .dash-table-row {
      grid-template-columns: 1fr 1fr 1fr !important;
      padding: 8px 12px !important;
      font-size: 11px !important;
      gap: 4px;
    }
    
    .dash-table-row.head {
      font-size: 9px !important;
    }
    
    .dash-table-row .dash-cell:nth-child(4),
    .dash-table-row .dash-cell:nth-child(5) {
      display: none !important;
    }
    
    .dash-cell-name {
      font-size: 11px !important;
      gap: 6px !important;
    }
    
    .dash-cell-icon {
      width: 20px !important;
      height: 20px !important;
      font-size: 10px !important;
    }
    
    .dash-status {
      font-size: 9px !important;
      padding: 2px 6px !important;
    }
    
    /* Badge */
    .hero-badge {
      font-size: 11px !important;
      padding: 4px 12px !important;
      margin-bottom: 16px !important;
    }
    
    .hero-badge-dot {
      width: 6px !important;
      height: 6px !important;
    }

    /* ===== PHONE CAROUSEL MOBILE ===== */
    .carousel-section {
      padding: 60px 0 !important;
    }
    
    .carousel-section h2 {
      font-size: 26px !important;
      padding: 0 16px;
    }
    
    .carousel-section p {
      font-size: 15px !important;
      padding: 0 16px;
    }
    
    .carousel-stage {
      height: 380px !important;
      perspective: 800px !important;
    }
    
    .phone-card {
      width: 150px !important;
    }
    
    .phone-shell {
      border-radius: 20px !important;
      padding: 3px !important;
      box-shadow: 0 0 0 1px rgba(150,175,170,0.5), 0 12px 28px rgba(13,30,28,0.15), inset 0 1px 0 rgba(255,255,255,0.6) !important;
    }
    
    .phone-screen {
      border-radius: 17px !important;
    }
    
    .phone-content {
      padding: 6px !important;
    }
    
    .phone-topbar {
      margin-bottom: 4px !important;
    }
    
    .phone-topbar-label {
      font-size: 6px !important;
    }
    
    .phone-dot {
      width: 14px !important;
      height: 14px !important;
    }
    
    .phone-hero {
      padding: 2px 4px 4px !important;
    }
    
    .phone-hero-title {
      font-size: 7px !important;
      margin-bottom: 2px !important;
    }
    
    .phone-hero-sub {
      font-size: 5.5px !important;
    }
    
    .phone-btn {
      font-size: 5px !important;
      padding: 2px 6px !important;
      margin-top: 3px !important;
    }
    
    .phone-cards {
      padding: 2px 4px !important;
      gap: 3px !important;
    }
    
    .phone-card-item {
      padding: 4px 6px !important;
      border-radius: 6px !important;
      gap: 4px !important;
    }
    
    .phone-card-icon {
      width: 16px !important;
      height: 16px !important;
      border-radius: 4px !important;
    }
    
    .phone-card-icon svg {
      width: 8px !important;
      height: 8px !important;
    }
    
    .phone-card-title {
      height: 3px !important;
    }
    
    .phone-card-sub {
      height: 3px !important;
    }
    
    .phone-card-val {
      font-size: 6px !important;
    }
    
    .phone-nav {
      padding: 4px 6px !important;
      gap: 2px !important;
    }
    
    .phone-nav-dot {
      width: 10px !important;
      height: 10px !important;
    }
    
    .phone-nav-label {
      font-size: 3.5px !important;
    }
    
    /* Carousel controls mobile */
    .carousel-controls {
      gap: 16px;
      margin-top: 32px;
    }
    
    .carousel-btn {
      width: 36px !important;
      height: 36px !important;
    }
    
    .carousel-btn svg {
      width: 14px !important;
      height: 14px !important;
    }
    
    .carousel-dots {
      gap: 6px;
    }
    
    .carousel-dot {
      width: 6px !important;
      height: 6px !important;
    }
    
    .carousel-dot.active {
      width: 18px !important;
    }
    
    /* Section label mobile */
    .section-label {
      font-size: 9px !important;
      padding: 4px 10px !important;
    }
  }

  @media (max-width: 480px) {
    .carousel-stage {
      height: 320px !important;
      perspective: 600px !important;
    }
    
    .phone-card {
      width: 120px !important;
    }
    
    .phone-shell {
      border-radius: 16px !important;
      padding: 2px !important;
    }
    
    .phone-screen {
      border-radius: 14px !important;
    }
    
    .phone-content {
      padding: 4px !important;
    }
    
    .phone-topbar-label {
      font-size: 5px !important;
    }
    
    .phone-dot {
      width: 10px !important;
      height: 10px !important;
    }
    
    .phone-hero-title {
      font-size: 6px !important;
    }
    
    .phone-hero-sub {
      font-size: 4.5px !important;
    }
    
    .phone-btn {
      font-size: 4px !important;
      padding: 1px 4px !important;
    }
    
    .phone-card-item {
      padding: 3px 4px !important;
    }
    
    .phone-card-icon {
      width: 12px !important;
      height: 12px !important;
    }
    
    .phone-card-val {
      font-size: 5px !important;
    }
    
    .phone-nav-dot {
      width: 8px !important;
      height: 8px !important;
    }
    
    .phone-nav-label {
      font-size: 3px !important;
    }
    
    /* Hero text for very small screens */
    .hero h1 {
      font-size: 24px !important;
    }
    
    .hero p {
      font-size: 13px !important;
    }
  }
`}</style>
    </div>
  );
}
