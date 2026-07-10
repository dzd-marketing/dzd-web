import React, { useState, useEffect } from 'react';

const PHRASES = [
  'Digital Marketing.',
  'SMM Tips.',
  'AI Tools.',
  'Web Tutorials.',
  'SEO Guides.',
  'Growth Hacks.',
];

const BlogTypewriterTitle: React.FC = () => {
  const [text, setText] = useState('');
  const [index, setIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [reverse, setReverse] = useState(false);
  const [blink, setBlink] = useState(true);

  // Blinking cursor
  useEffect(() => {
    const id = setInterval(() => setBlink((prev) => !prev), 500);
    return () => clearInterval(id);
  }, []);

  // Typing logic
  useEffect(() => {
    if (subIndex === PHRASES[index].length + 1 && !reverse) {
      const timeout = setTimeout(() => setReverse(true), 1500);
      return () => clearTimeout(timeout);
    }
    if (subIndex === 0 && reverse) {
      setReverse(false);
      setIndex((prev) => (prev + 1) % PHRASES.length);
      return;
    }
    const timeout = setTimeout(
      () => setSubIndex((prev) => prev + (reverse ? -1 : 1)),
      reverse ? 50 : 100
    );
    return () => clearTimeout(timeout);
  }, [subIndex, index, reverse]);

  useEffect(() => {
    setText(PHRASES[index].substring(0, subIndex));
  }, [subIndex, index]);

  return (
    <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-slate-900 dark:text-white mb-6 tracking-tighter leading-tight min-h-[130px] md:min-h-[170px]">
      Insights &amp;{' '}
      <br className="hidden sm:block" />
      <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
        {text}
      </span>
      <span
        className={`text-blue-600 ml-1 inline-block w-[3px] h-[0.8em] align-middle bg-blue-600 ${
          blink ? 'opacity-100' : 'opacity-0'
        } transition-opacity duration-100`}
      />
    </h1>
  );
};

export default BlogTypewriterTitle;
