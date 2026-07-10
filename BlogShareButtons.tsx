import React, { useState } from 'react';
import { Facebook, Twitter, Linkedin, Link as LinkIcon, Check } from 'lucide-react';

const BlogShareButtons: React.FC<{ title: string }> = ({ title }) => {
  const [copied, setCopied] = useState(false);

  const share = (platform: string) => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(title);
    const map: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    };
    window.open(map[platform], '_blank', 'width=600,height=400');
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const btnBase =
    'w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95';

  return (
    <div className="mt-10 pt-8 border-t border-slate-100 dark:border-white/5">
      <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">
        Share this post
      </p>
      <div className="flex items-center gap-3">
        <button
          onClick={() => share('facebook')}
          className={`${btnBase} bg-[#1877F2] text-white`}
          aria-label="Share on Facebook"
        >
          <Facebook size={18} />
        </button>
        <button
          onClick={() => share('twitter')}
          className={`${btnBase} bg-black text-white`}
          aria-label="Share on X / Twitter"
        >
          <Twitter size={18} />
        </button>
        <button
          onClick={() => share('linkedin')}
          className={`${btnBase} bg-[#0A66C2] text-white`}
          aria-label="Share on LinkedIn"
        >
          <Linkedin size={18} />
        </button>
        <button
          onClick={copyLink}
          className={`${btnBase} ${
            copied
              ? 'bg-green-500 text-white'
              : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/20'
          }`}
          aria-label="Copy link"
        >
          {copied ? <Check size={18} /> : <LinkIcon size={18} />}
        </button>
        {copied && (
          <span className="text-xs text-green-600 dark:text-green-400 font-semibold animate-fade-in">
            Link copied!
          </span>
        )}
      </div>
    </div>
  );
};

export default BlogShareButtons;
