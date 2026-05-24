import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, 
  Code, 
  Server, 
  Database, 
  CheckCircle, 
  Copy,
  Sparkles,
  Link as LinkIcon,
  Activity
} from 'lucide-react';

const RevealSection: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => {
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
    <div ref={ref} className={`reveal ${isActive ? 'active' : ''} transition-all duration-700 opacity-0 translate-y-8 ${className}`}>
      {children}
    </div>
  );
};

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={handleCopy} className="text-slate-400 hover:text-white transition-colors p-1 bg-white/5 rounded-md border border-white/10" title="Copy to clipboard">
      {copied ? <CheckCircle size={14} className="text-green-500" /> : <Copy size={14} />}
    </button>
  );
};

const CodeBlock = ({ code, language = 'json' }: { code: string; language?: string }) => (
  <div className="relative group rounded-xl overflow-hidden bg-[#0f172a] border border-slate-700/50 shadow-xl">
    <div className="flex items-center justify-between px-4 py-2 bg-slate-800/50 border-b border-slate-700/50">
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
        <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
        <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
        <span className="ml-2 text-xs font-mono text-slate-400 uppercase tracking-wider">{language}</span>
      </div>
      <CopyButton text={code} />
    </div>
    <pre className="p-4 overflow-x-auto text-sm font-mono text-slate-300 leading-relaxed">
      <code>{code}</code>
    </pre>
  </div>
);

const EndpointTable = ({ rows }: { rows: { param: string; desc: string }[] }) => (
  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] shadow-sm">
    <table className="w-full min-w-[500px] text-left border-collapse">
      <thead>
        <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
          <th className="py-3 px-4 font-black text-sm text-slate-900 dark:text-white w-1/3">Parameters</th>
          <th className="py-3 px-4 font-black text-sm text-slate-900 dark:text-white">Description</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
            <td className="py-3 px-4 text-sm font-mono text-blue-600 dark:text-blue-400 align-top">{row.param}</td>
            <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">{row.desc}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const SectionHeading = ({ title, icon: Icon }: { title: string; icon: any }) => (
  <div className="flex items-center gap-3 mb-4 sm:mb-6">
    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600 shrink-0">
      <Icon size={18} />
    </div>
    <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{title}</h3>
  </div>
);

export default function ApiPage() {
  const [activeTab, setActiveTab] = useState('0');

  useEffect(() => {
    // Inject keyframes for RevealSection if not already present
    const style = document.createElement('style');
    style.innerHTML = `
      .reveal.active {
        opacity: 1;
        transform: translateY(0);
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const serviceTypeTabs = [
    { id: '0', label: 'Default' },
    { id: '10', label: 'Package' },
    { id: '2', label: 'Custom Comments' },
    { id: '9', label: 'Mentions' },
    { id: '6', label: 'Mentions Hashtag' },
    { id: '15', label: 'Comment Likes' },
    { id: '17', label: 'Poll' },
    { id: '20', label: 'Invites from Groups' },
    { id: '100', label: 'Subscriptions' },
  ];

  const getAddOrderParams = () => {
    const baseParams = [
      { param: 'key', desc: 'Your API key' },
      { param: 'action', desc: 'add' },
      { param: 'service', desc: 'Service ID' },
      { param: 'link', desc: 'Link to page' },
    ];
    
    switch (activeTab) {
      case '0': return [...baseParams, { param: 'quantity', desc: 'Needed quantity' }, { param: 'runs (optional)', desc: 'Runs to deliver' }, { param: 'interval (optional)', desc: 'Interval in minutes' }];
      case '10': return [...baseParams];
      case '2': return [...baseParams, { param: 'comments', desc: 'Comments list separated by \\r\\n or \\n' }];
      case '9': return [...baseParams, { param: 'quantity', desc: 'Needed quantity' }, { param: 'usernames', desc: 'Usernames list separated by \\r\\n or \\n' }];
      case '6': return [...baseParams, { param: 'quantity', desc: 'Needed quantity' }, { param: 'hashtag', desc: 'Hashtag to scrape usernames from' }];
      case '15': return [...baseParams, { param: 'quantity', desc: 'Needed quantity' }, { param: 'username', desc: 'Username of the comment owner' }];
      case '17': return [...baseParams, { param: 'quantity', desc: 'Needed quantity' }, { param: 'answer_number', desc: 'Answer number of the poll' }];
      case '20': return [...baseParams, { param: 'quantity', desc: 'Needed quantity' }, { param: 'groups', desc: 'Groups list separated by \\r\\n or \\n' }];
      case '100': return [
        { param: 'key', desc: 'Your API key' },
        { param: 'action', desc: 'add' },
        { param: 'service', desc: 'Service ID' },
        { param: 'username', desc: 'Username' },
        { param: 'min', desc: 'Quantity min' },
        { param: 'max', desc: 'Quantity max' },
        { param: 'posts (optional)', desc: 'Use this parameter if you want to limit the number of new (future) posts that will be parsed.' },
        { param: 'old_posts (optional)', desc: 'Number of existing posts that will be parsed.' },
        { param: 'delay', desc: 'Delay in minutes. Possible values: 0, 5, 10, 15, 20, 30, 40, 50, 60, 90, 120, 150, 180, 210, 240, 270, 300, 360, 420, 480, 540, 600' },
        { param: 'expiry (optional)', desc: 'Expiry date. Format d/m/Y' }
      ];
      default: return baseParams;
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-[#020617] min-h-screen selection:bg-blue-600/30 pb-20">
      {/* HERO SECTION */}
      <section className="relative pt-24 sm:pt-32 pb-16 lg:pt-40 lg:pb-20 overflow-hidden">
        <div className="mesh-bg opacity-40 absolute inset-0 pointer-events-none">
          <div className="blob -top-20 -left-20 animate-pulse-slow bg-blue-600/20 w-96 h-96 rounded-full blur-3xl absolute"></div>
          <div className="blob top-1/2 -right-20 animate-float bg-purple-600/10 w-[30rem] h-[30rem] rounded-full blur-3xl absolute" style={{ animationDelay: '2s' }}></div>
          <div className="blob -bottom-40 left-1/4 animate-pulse-slow bg-cyan-600/10 w-80 h-80 rounded-full blur-3xl absolute" style={{ animationDelay: '4s' }}></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <RevealSection className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-blue-600/10 dark:bg-blue-500/20 border border-blue-600/30 px-4 py-2 rounded-full mb-4 sm:mb-6">
              <Sparkles size={14} className="text-blue-600 dark:text-blue-400" />
              <span className="text-blue-600 dark:text-blue-400 text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em]">DEVELOPER RESOURCES</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white leading-[1.1] mb-4 sm:mb-6 tracking-tighter">
              RESTful <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">API</span>
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed">
              Integrate our SMM services directly into your own applications with our powerful, developer-friendly API.
            </p>
          </RevealSection>
        </div>
      </section>

      {/* CONTENT SECTION */}
      <section className="px-4">
        <div className="max-w-5xl mx-auto">
          
          {/* API URL Info */}
          <RevealSection className="mb-8 lg:mb-12">
            <div className="bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                <div className="flex flex-col gap-2 p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">HTTP Method</span>
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold">
                    <span className="px-2 py-1 rounded bg-green-500/20 text-green-600 dark:text-green-400 text-xs uppercase tracking-wider">POST</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2 p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 md:col-span-2 overflow-hidden">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">API URL</span>
                  <div className="flex items-center justify-between gap-2 text-slate-900 dark:text-white font-mono text-sm bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <LinkIcon size={14} className="text-blue-500 shrink-0" />
                      <span className="truncate">https://dzd-marketing.site/api/v2</span>
                    </div>
                    <div className="shrink-0">
                      <CopyButton text="https://dzd-marketing.site/api/v2" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2 p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">Response Format</span>
                  <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold">
                    <Code size={16} className="text-blue-500" />
                    JSON
                  </div>
              </div>
            </div>
          </RevealSection>

          <div className="space-y-6 sm:space-y-10 lg:space-y-12">
            
            {/* Service List */}
            <RevealSection>
              <div className="bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
                <SectionHeading title="Service List" icon={Server} />
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                  <div className="min-w-0">
                    <EndpointTable rows={[
                      { param: 'key', desc: 'Your API key' },
                      { param: 'action', desc: 'services' },
                    ]} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mb-3 uppercase tracking-wider">Example Response</h4>
                    <CodeBlock code={`[
    {
        "service": 1,
        "name": "Followers",
        "type": "Default",
        "category": "First Category",
        "rate": "0.90",
        "min": "50",
        "max": "10000",
        "refill": true,
        "cancel": true
    },
    {
        "service": 2,
        "name": "Comments",
        "type": "Custom Comments",
        "category": "Second Category",
        "rate": "8",
        "min": "10",
        "max": "1500",
        "refill": false,
        "cancel": true
    }
]`} />
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Add Order */}
            <RevealSection>
              <div className="bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
                <SectionHeading title="Add Order" icon={Terminal} />
                <div className="mb-6">
                  <label className="block text-sm font-black text-slate-900 dark:text-white mb-2 uppercase tracking-wider">Select Service Type</label>
                  <div className="flex flex-wrap gap-2">
                    {serviceTypeTabs.map(tab => (
                      <button 
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                          activeTab === tab.id 
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' 
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                  <div className="transition-all duration-300 min-w-0">
                    <EndpointTable rows={getAddOrderParams()} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mb-3 uppercase tracking-wider">Example Response</h4>
                    <CodeBlock code={`{
    "order": 23501
}`} />
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Order Status */}
            <RevealSection>
              <div className="bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
                <SectionHeading title="Order Status" icon={Activity} />
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                  <div className="min-w-0">
                    <EndpointTable rows={[
                      { param: 'key', desc: 'Your API key' },
                      { param: 'action', desc: 'status' },
                      { param: 'order', desc: 'Order ID' },
                    ]} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mb-3 uppercase tracking-wider">Example Response</h4>
                    <CodeBlock code={`{
    "charge": "0.27819",
    "start_count": "3572",
    "status": "Partial",
    "remains": "157",
    "currency": "USD"
}`} />
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Multiple Orders Status */}
            <RevealSection>
              <div className="bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
                <SectionHeading title="Multiple Orders Status" icon={Database} />
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                  <div className="min-w-0">
                    <EndpointTable rows={[
                      { param: 'key', desc: 'Your API key' },
                      { param: 'action', desc: 'status' },
                      { param: 'orders', desc: 'Order IDs (separated by a comma, up to 100 IDs)' },
                    ]} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mb-3 uppercase tracking-wider">Example Response</h4>
                    <CodeBlock code={`{
    "1": {
        "charge": "0.27819",
        "start_count": "3572",
        "status": "Partial",
        "remains": "157",
        "currency": "USD"
    },
    "10": {
        "error": "Incorrect order ID"
    },
    "100": {
        "charge": "1.44219",
        "start_count": "234",
        "status": "In progress",
        "remains": "10",
        "currency": "USD"
    }
}`} />
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Create Refill */}
            <RevealSection>
              <div className="bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
                <SectionHeading title="Create Refill" icon={CheckCircle} />
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                  <div className="min-w-0">
                    <EndpointTable rows={[
                      { param: 'key', desc: 'Your API key' },
                      { param: 'action', desc: 'refill' },
                      { param: 'order', desc: 'Order ID' },
                    ]} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mb-3 uppercase tracking-wider">Example Response</h4>
                    <CodeBlock code={`{
    "refill": "1"
}`} />
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Multiple Refill */}
            <RevealSection>
              <div className="bg-white dark:bg-[#0a0f1c] rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
                <SectionHeading title="Create Multiple Refill" icon={Database} />
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                  <div className="min-w-0">
                    <EndpointTable rows={[
                      { param: 'key', desc: 'Your API key' },
                      { param: 'action', desc: 'refill' },
                      { param: 'orders', desc: 'Order IDs (separated by a comma, up to 100 IDs)' },
                    ]} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mb-3 uppercase tracking-wider">Example Response</h4>
                    <CodeBlock code={`[
    {
        "order": 1,
        "refill": 1
    },
    {
        "order": 2,
        "refill": 2
    },
    {
        "order": 3,
        "refill": {
            "error": "Incorrect order ID"
        }
    }
]`} />
                  </div>
                </div>
              </div>
            </RevealSection>

          </div>
        </div>
      </section>
    </div>
  );
}
