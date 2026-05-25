import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, Zap } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const isLoggedIn = localStorage.getItem('token') !== null;

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 20 - 10,
        y: (e.clientY / window.innerHeight) * 20 - 10,
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleServicesClick = () => {
    if (isLoggedIn) {
      navigate('/dashboard/services');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fb] dark:bg-[#191c1e] flex items-center justify-center px-4 overflow-hidden relative transition-colors duration-300 pt-24 md:pt-32">
      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-20px); }
        }
        .animate-bounce-custom {
          animation: bounce 2s ease-in-out infinite;
        }
        .error-glow {
          filter: drop-shadow(0 0 20px rgba(59, 130, 246, 0.3));
        }
      `}</style>

      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#2170e4] dark:bg-[#adc6ff] rounded-full blur-[100px]"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#6063ee] dark:bg-[#c0c1ff] rounded-full blur-[100px]"></div>
      </div>

      {/* Mouse following decorative shapes */}
      <div className="hidden lg:block absolute top-1/4 left-10 opacity-10 rotate-12 scale-150 pointer-events-none" style={{ transform: `translate(${mousePosition.x * -1}px, ${mousePosition.y * -1}px) rotate(12deg) scale(1.5)` }}>
        <div className="w-32 h-32 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg blur-sm"></div>
      </div>
      <div className="hidden lg:block absolute bottom-1/4 right-10 opacity-10 -rotate-12 scale-150 pointer-events-none" style={{ transform: `translate(${mousePosition.x}px, ${mousePosition.y}px) rotate(-12deg) scale(1.5)` }}>
        <div className="w-32 h-32 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full blur-sm"></div>
      </div>

      {/* Main Content */}
      <section className="max-w-4xl w-full text-center relative z-10 py-8">
        
        {/* Geometric 404 Illustration */}
        <div className="mb-8 flex justify-center items-center">
          <div className="relative group">
            <h1 className="text-[36px] md:text-[48px] font-black text-[#0058be] dark:text-[#adc6ff] flex items-center justify-center gap-2 error-glow select-none">
              4
              <span className="inline-block animate-bounce-custom">
                <span className="text-[80px] md:text-[120px] font-bold text-[#0058be] dark:text-[#adc6ff]">☁️</span>
              </span>
              4
            </h1>
            
            {/* Orbiting decorative icons */}
            <span className="absolute -top-10 -right-10 text-[#4648d4] dark:text-[#c0c1ff] opacity-50 animate-pulse text-[32px]">📈</span>
            <span className="absolute -bottom-5 -left-12 text-[#006947] dark:text-[#6ffbbe] opacity-40 text-[24px]">🚀</span>
            <span className="absolute top-1/2 -left-20 text-[#0058be] dark:text-[#adc6ff] opacity-30 text-[40px]">🌐</span>
          </div>
        </div>

        {/* Copy Content */}
        <div className="space-y-4 px-4">
          <h2 className="text-[30px] font-bold text-[#191c1e] dark:text-[#eff1f3]">
            Oops! The page you're looking for doesn't exist.
          </h2>
          <p className="text-[18px] text-[#424754] dark:text-[#c2c6d6] max-w-2xl mx-auto leading-relaxed">
            It seems you've drifted off our social marketing map. The page you requested might have been moved, deleted, or is temporarily unavailable. Let's get your marketing strategy back on track.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col md:flex-row gap-4 justify-center items-center">
          <button
            onClick={() => navigate('/')}
            className="w-full md:w-auto px-8 py-4 bg-[#0058be] hover:bg-[#004395] text-white rounded-xl font-semibold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Home size={20} />
            Back to Home
          </button>
          <button
            onClick={() => navigate('/support')}
            className="w-full md:w-auto px-8 py-4 bg-[#e0e3e5] dark:bg-[#2d3133] text-[#191c1e] dark:text-[#eff1f3] rounded-xl font-semibold hover:bg-[#d8dadc] dark:hover:bg-[#424754] transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Zap size={20} />
            Contact Support
          </button>
        </div>

        {/* Redirect Bento Cards */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-3xl mx-auto">
          {/* Card 1 - Services */}
          <button
            onClick={handleServicesClick}
            className="group bg-[#ffffff] dark:bg-[#2d3133] p-6 rounded-xl border border-[#c2c6d6] dark:border-[#424754] shadow-sm hover:shadow-lg transition-all hover:-translate-y-1 text-left"
          >
            <div className="w-12 h-12 rounded-lg bg-[#0058be]/10 dark:bg-[#adc6ff]/10 flex items-center justify-center text-[#0058be] dark:text-[#adc6ff] mb-4 group-hover:bg-[#0058be] group-hover:text-white dark:group-hover:bg-[#adc6ff] dark:group-hover:text-[#191c1e] transition-colors">
              <span className="text-2xl">📚</span>
            </div>
            <h3 className="text-[18px] font-bold text-[#191c1e] dark:text-[#eff1f3] mb-2">Browse Services</h3>
            <p className="text-[14px] text-[#424754] dark:text-[#c2c6d6]">Explore our full catalog of SMM solutions.</p>
          </button>

          {/* Card 2 - How To Use */}
          <button
            onClick={() => navigate('/guaid')}
            className="group bg-[#ffffff] dark:bg-[#2d3133] p-6 rounded-xl border border-[#c2c6d6] dark:border-[#424754] shadow-sm hover:shadow-lg transition-all hover:-translate-y-1 text-left"
          >
            <div className="w-12 h-12 rounded-lg bg-[#4648d4]/10 dark:bg-[#c0c1ff]/10 flex items-center justify-center text-[#4648d4] dark:text-[#c0c1ff] mb-4 group-hover:bg-[#4648d4] group-hover:text-white dark:group-hover:bg-[#c0c1ff] dark:group-hover:text-[#191c1e] transition-colors">
              <span className="text-2xl">📖</span>
            </div>
            <h3 className="text-[18px] font-bold text-[#191c1e] dark:text-[#eff1f3] mb-2">How To Use</h3>
            <p className="text-[14px] text-[#424754] dark:text-[#c2c6d6]">Learn how to use our platform effectively.</p>
          </button>

          {/* Card 3 - API Docs */}
          <button
            onClick={() => navigate('/api')}
            className="group bg-[#ffffff] dark:bg-[#2d3133] p-6 rounded-xl border border-[#c2c6d6] dark:border-[#424754] shadow-sm hover:shadow-lg transition-all hover:-translate-y-1 text-left"
          >
            <div className="w-12 h-12 rounded-lg bg-[#006947]/10 dark:bg-[#6ffbbe]/10 flex items-center justify-center text-[#006947] dark:text-[#6ffbbe] mb-4 group-hover:bg-[#006947] group-hover:text-white dark:group-hover:bg-[#6ffbbe] dark:group-hover:text-[#191c1e] transition-colors">
              <span className="text-2xl">💻</span>
            </div>
            <h3 className="text-[18px] font-bold text-[#191c1e] dark:text-[#eff1f3] mb-2">API Docs</h3>
            <p className="text-[14px] text-[#424754] dark:text-[#c2c6d6]">Technical guides for seamless integration.</p>
          </button>
        </div>
      </section>
    </div>
  );
}