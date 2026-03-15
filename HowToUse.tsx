import React, { useState } from 'react';
import { 
  ArrowRight, 
  CheckCircle2, 
  Zap, 
  HelpCircle, 
  AlertTriangle, 
  RefreshCcw, 
  ShieldCheck, 
  MessageSquare,
  Wallet,
  ChevronDown,
  Info,
  XCircle,
  Eye,
  TrendingDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const HowToUse = () => {
  const [lang, setLang] = useState('en');
  const [showMore, setShowMore] = useState(false);
  const navigate = useNavigate();

  const content = {
    en: {
      title: "HOW TO USE",
      subtitle: "Master the platform in 3 simple steps",
      steps: [
        { id: "01", title: "Gain money", desc: "Transfer funds to provided details. Upload receipt, and balance updates instantly.", icon: <Wallet className="text-blue-500" /> },
        { id: "02", title: "Select Right Service", desc: "Choose categories with specific labels like Non-Drop or Refill.", icon: <HelpCircle className="text-blue-500" /> },
        { id: "03", title: "Track & Execute", desc: "Input link correctly and watch our high-frequency nodes deliver.", icon: <Zap className="text-blue-500" /> }
      ],
      terminology: {
        title: "Service Terminology",
        desc: "Understanding our service tags is key.",
        items: [
          { label: "Non-Drop", detail: "Highest quality. No decrease over time." },
          { label: "Refill", detail: "Free refill if counts drop within the period." },
          { label: "No-Refill", detail: "Budget services. No replacements provided." },
          { label: "Cancel Enabled", detail: "Manual cancellation & refund possible." }
        ]
      },
      warning: "IMPORTANT: Double-check your Link before ordering. Ensure profile is PUBLIC.If there is any problem, please contact us.",
      cta: "Contact Support",
      readMore: "Read Advanced Service Guide",
      detailedTitle: "Deep Dive: Understanding Service Quality",
      detailedDesc: "Detailed guide about Drop, Refill and Cancellation protocols."
    },
    si: {
      title: "භාවිතා කරන ආකාරය",
      subtitle: "පියවර 3කින් සේවාව ලබා ගන්නා ආකාරය",
      steps: [
        { id: "01", title: "මුදල් ලබාගන්න", desc: "මුදල් තැන්පත් කර රිසිට්පත එවන්න. එවිට Wallet Balance එක අප්ඩේට් වේ.", icon: <Wallet className="text-blue-500" /> },
        { id: "02", title: "සේවාව තෝරන්න", desc: "Non-Drop හෝ Refill වැනි ලේබල් පරීක්ෂා කර නිවැරදි සේවාව තෝරන්න.", icon: <HelpCircle className="text-blue-500" /> },
        { id: "03", title: "ඇණවුම ලබා දෙන්න", desc: "Link එක නිවැරදිව ඇතුළත් කර ඕඩර් එක ලබා දෙන්න.", icon: <Zap className="text-blue-500" /> }
      ],
      terminology: {
        title: "සේවාවන් පිළිබඳ දැනුවත් වීම",
        desc: "හොඳම ප්‍රතිඵල සඳහා මෙම වචන වටහා ගන්න.",
        items: [
          { label: "Non-Drop", detail: "කාලයත් සමඟ අඩුවීමක් සිදු නොවේ." },
          { label: "Refill", detail: "අඩු වුවහොත් නොමිලේ නැවත ලබා දේ." },
          { label: "No-Refill", detail: "අඩු වුවහොත් නැවත ලබා දිය නොහැක." },
          { label: "Cancel Enabled", detail: "අවලංගු කර මුදල් ලබා ගත හැක." }
        ]
      },
      warning: "විශේෂ අවධානයට: Link එක පරීක්ෂා කරන්න. ගිණුම Public බව තහවුරු කරන්න.කුමක් හෝ ගැටලුවක් ඇතිනම් අපව සම්බන්ද කරගන්න.",
      cta: "අපට කියන්න",
      readMore: "වැඩිදුර විස්තර කියවන්න",
      detailedTitle: "සේවාවන්හි ගුණාත්මකභාවය පිළිබඳ ගැඹුරු විග්‍රහය",
      detailedDesc: "Drop, Refill සහ Cancel ගැන සියලු විස්තර මෙතැනින් බලන්න."
    }
  };

  const current = content[lang];

  return (
    <div className="bg-slate-50 dark:bg-[#020617] py-24 lg:py-40 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="max-w-7xl mx-auto px-4 relative z-10">
        
        {/* Language Switcher */}
        <div className="flex justify-center mb-16">
          <div className="inline-flex p-1 bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-white/5 shadow-xl">
            {['en', 'si'].map((l) => (
              <button key={l} onClick={() => setLang(l)} className={`px-8 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${lang === l ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400'}`}>
                {l === 'en' ? 'English' : 'සිංහල'}
              </button>
            ))}
          </div>
        </div>

        {/* Header & Steps */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white mb-6 tracking-tighter leading-none">{current.title}</h2>
          <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">{current.subtitle}</p>
        </div>

        {/* Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {current.steps.map((s, i) => (
            <div key={i} className="group p-10 bg-white dark:bg-[#050b1a] rounded-[3rem] border border-slate-200 dark:border-white/5 shadow-sm hover:border-blue-500/50 transition-all hover:-translate-y-2">
              <div className="flex justify-between items-start mb-10">
                <div className="w-14 h-14 bg-blue-600/10 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all">
                  {s.icon}
                </div>
                <span className="text-4xl font-black text-slate-100 dark:text-white/5">{s.id}</span>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">{s.title}</h3>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* READ MORE SECTION */}
        <div className="flex justify-center mb-10">
          <button 
            onClick={() => setShowMore(!showMore)}
            className="group flex items-center gap-3 bg-slate-200 dark:bg-white/5 px-10 py-5 rounded-[2rem] font-black text-slate-900 dark:text-white hover:bg-blue-600 hover:text-white transition-all shadow-xl active:scale-95"
          >
            {current.readMore}
            <ChevronDown className={`transition-transform duration-500 ${showMore ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {showMore && (
          <div className="animate-reveal-down space-y-16">
            <div className="text-center max-w-2xl mx-auto">
              <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">{current.detailedTitle}</h3>
              <p className="text-slate-500 font-medium">{current.detailedDesc}</p>
            </div>

            {/* Drop, Refill, Cancel Cards */}
<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
  
  {/* DROP Card */}
  <div className="bg-white dark:bg-[#050b1a] rounded-[3rem] p-8 border border-slate-200 dark:border-white/5 flex flex-col">
    <div className="flex items-center gap-4 mb-6">
      <div className="w-12 h-12 bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-500">
        <TrendingDown size={24} />
      </div>
      <h4 className="text-xl font-black text-slate-900 dark:text-white uppercase italic">Drop</h4>
    </div>
    
    {/* Full Width Image Area - No Padding/Box */}
    <div className="w-full mb-6 overflow-hidden rounded-[2rem]">
      <img 
        src="https://res.cloudinary.com/dzfbtko0t/image/upload/v1773595641/HowToUse-NODROP_w8nb5j.png" 
        alt="Drop Guide" 
        className="w-full h-auto block object-cover" 
      />
    </div>

    <div className="space-y-4 flex-grow">
      <p className="text-slate-500 text-sm font-semibold leading-relaxed">
        {lang === 'en' ? 
          "Some social media platforms update their security often, which may cause counts to decrease. This is what we call a 'Drop'." : 
          "සමාජ මාධ්‍ය ජාලයන්හි පද්ධති යාවත්කාලීන වීම් නිසා සමහර විට ඔබ ලබාගත් ප්‍රමාණයන් අඩුවිය හැක. මෙය 'Drop' වීමක් ලෙස හඳුන්වයි.ඔබ Non drop සේවාවක් ලබාගන්නේනම් මෙය සිදු නොවේ."}
      </p>
      <ul className="text-xs space-y-2 text-slate-400">
        <li className="flex gap-2"><Check size={14} className="text-blue-500 shrink-0"/> {lang === 'en' ? 'Happens with Budget services' : 'සාමාන්‍ය මිල අඩු සේවාවල සිදුවේ'}</li>
        <li className="flex gap-2"><Check size={14} className="text-blue-500 shrink-0"/> {lang === 'en' ? 'Depends on Platform algorithm' : 'Social Media ඇල්ගොරිතම මත රඳා පවතී'}</li>
      </ul>
    </div>
  </div>

  {/* REFILL Card */}
  <div className="bg-white dark:bg-[#050b1a] rounded-[3rem] p-8 border border-slate-200 dark:border-white/5 flex flex-col shadow-2xl shadow-blue-500/5 ring-1 ring-blue-500/20">
    <div className="flex items-center gap-4 mb-6">
      <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500">
        <RefreshCcw size={24} />
      </div>
      <h4 className="text-xl font-black text-slate-900 dark:text-white uppercase italic">Refill</h4>
    </div>

    {/* Full Width Image Area - No Padding/Box */}
    <div className="w-full mb-6 overflow-hidden rounded-[2rem]">
      <img 
        src="https://res.cloudinary.com/dzfbtko0t/image/upload/v1773594406/HowToUse-Refill_wvbobg.png" 
        alt="Refill Guide" 
        className="w-full h-auto block object-cover" 
      />
    </div>

    <div className="space-y-4 flex-grow">
      <p className="text-slate-500 text-sm font-semibold leading-relaxed">
        {lang === 'en' ? 
          "If for some reason the service is low or you have received a free service, it can be replenished with one.(This is based on the date and time it contains.)" : 
          "යම් හේතුවකින් සේවාව අඩු උවහොත් No-Refill රහිත සේවාවක් ලබා ගෙන ඇතිනම් එය Order hstry Page එක මගින් නවත පුරවා ගත හැක(එහි ඇති දින වකවානුව මත මෙය පදනම් වේ)."}
      </p>
      <ul className="text-xs space-y-2 text-slate-400">
        <li className="flex gap-2"><Check size={14} className="text-green-500 shrink-0"/> {lang === 'en' ? 'Click Refill button manually' : 'මැනුවල් රිෆිල් බොත්තම ඔබන්න'}</li>
        <li className="flex gap-2"><Check size={14} className="text-green-500 shrink-0"/> {lang === 'en' ? 'High quality stability' : 'ඉහළ ගුණාත්මකභාවය සහ ස්ථාවරත්වය'}</li>
      </ul>
    </div>
  </div>

  {/* CANCEL Card */}
  <div className="bg-white dark:bg-[#050b1a] rounded-[3rem] p-8 border border-slate-200 dark:border-white/5 flex flex-col">
    <div className="flex items-center gap-4 mb-6">
      <div className="w-12 h-12 bg-red-500/10 rounded-xl flex items-center justify-center text-red-500">
        <XCircle size={24} />
      </div>
      <h4 className="text-xl font-black text-slate-900 dark:text-white uppercase italic">Cancel</h4>
    </div>

    {/* Full Width Image Area - No Padding/Box */}
    <div className="w-full mb-6 overflow-hidden rounded-[2rem]">
      <img 
        src="https://res.cloudinary.com/dzfbtko0t/image/upload/v1773596131/HowToUseDROP_y60dyf.png" 
        alt="Cancel Guide" 
        className="w-full h-auto block object-cover" 
      />
    </div>

    <div className="space-y-4 flex-grow">
      <p className="text-slate-500 text-sm font-semibold leading-relaxed">
        {lang === 'en' ? 
          "Only orders marked 'Cancel Enabled' can be manually stopped. If an order fails, funds return to your wallet automatically.This does not happen if you are receiving a service." : 
          "'Cancel Enabled' ඕඩර් පමණක් නැවැත්විය හැක. ඕඩර් එකක් අසාර්ථක වුවහොත් මුදල් ස්වයංක්‍රීයව Wallet එකට ලැබේ."}
      </p>
      <ul className="text-xs space-y-2 text-slate-400">
        <li className="flex gap-2"><Check size={14} className="text-red-500 shrink-0"/> {lang === 'en' ? 'Refund on system failure' : 'සිස්ටම් දෝෂයකදී මුදල් ආපසු ලැබේ'}</li>
        <li className="flex gap-2"><Check size={14} className="text-red-500 shrink-0"/> {lang === 'en' ? 'Stop processing midway' : 'ඇණවුම නැවැත්විය හැක'}</li>
      </ul>
    </div>
  </div>

</div>

            {/* Quality Comparison Table */}
            <div className="bg-[#050b1a] rounded-[3rem] p-10 border border-white/5 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="pb-6 text-blue-500 font-black uppercase text-xs tracking-widest">Service Type</th>
                    <th className="pb-6 text-slate-400 font-black uppercase text-xs tracking-widest">Quality</th>
                    <th className="pb-6 text-slate-400 font-black uppercase text-xs tracking-widest">Stability</th>
                    <th className="pb-6 text-slate-400 font-black uppercase text-xs tracking-widest">Refill Support</th>
                  </tr>
                </thead>
                <tbody className="text-white font-bold">
                  <tr className="border-b border-white/5">
                    <td className="py-6 flex items-center gap-2 font-black uppercase tracking-tighter"><CheckCircle2 className="text-green-500" size={16}/> Non-Drop</td>
                    <td className="py-6 text-slate-400 font-medium">Real Profiles</td>
                    <td className="py-6 text-green-500">99.9% Permanent</td>
                    <td className="py-6 text-slate-500">Not Needed</td>
                  </tr>
                  <tr className="border-b border-white/5">
                    <td className="py-6 flex items-center gap-2 font-black uppercase tracking-tighter"><Eye className="text-blue-500" size={16}/> Refillable</td>
                    <td className="py-6 text-slate-400 font-medium">HQ Mixed</td>
                    <td className="py-6 text-amber-500">Stable</td>
                    <td className="py-6 text-blue-500">Free Refill</td>
                  </tr>
                  <tr>
                    <td className="py-6 flex items-center gap-2 font-black uppercase tracking-tighter"><Info className="text-slate-500" size={16}/> No Refill</td>
                    <td className="py-6 text-slate-400 font-medium">Economy</td>
                    <td className="py-6 text-red-500">Fluctuates</td>
                    <td className="py-6 text-red-500">No Refund</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Warning Banner */}
        <div className="mt-20 bg-amber-500/10 border border-amber-500/20 p-8 rounded-[3rem] flex flex-col md:flex-row items-center gap-6">
          <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-amber-500/20">
            <AlertTriangle size={32} />
          </div>
          <p className="text-slate-900 dark:text-slate-200 font-bold text-sm md:text-base text-center md:text-left leading-relaxed">
            {current.warning}
          </p>
        </div>
      </div>

      <style>{`
        @keyframes reveal-down {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-reveal-down {
          animation: reveal-down 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
    </div>
  );
};

// Simple Check icon for the list
const Check = ({ size, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export default HowToUse;
