import React, { useEffect, useState } from 'react';

interface Heading {
  id: string;
  text: string;
  level: number;
}

const BlogTableOfContents: React.FC<{ content: string }> = ({ content }) => {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState<string>('');

  // Parse markdown for h2/h3 headings
  useEffect(() => {
    if (!content) return;
    const extracted: Heading[] = [];
    content.split('\n').forEach((line) => {
      const m = line.match(/^(#{2,3})\s+(.+)$/);
      if (m) {
        const level = m[1].length;
        const text = m[2].trim();
        const id = text
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-');
        extracted.push({ id, text, level });
      }
    });
    setHeadings(extracted);
  }, [content]);

  // Intersection observer for active heading
  useEffect(() => {
    if (!headings.length) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => e.isIntersecting && setActiveId(e.target.id)),
      { rootMargin: '-100px 0px -65% 0px' }
    );
    headings.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () =>
      headings.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (el) observer.unobserve(el);
      });
  }, [headings]);

  if (!headings.length) return null;

  return (
    <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm">
      {/* ✅ LARGER TITLE */}
      <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-[0.15em] mb-5 flex items-center gap-3">
        <span className="w-6 h-0.5 bg-blue-600" />
        Table of Contents
      </h3>

      <nav className="relative pl-4 border-l border-slate-100 dark:border-white/5">
        <ul className="space-y-3 text-sm md:text-base">
          {headings.map((h) => (
            <li key={h.id} className={h.level === 3 ? 'pl-4' : ''}>
              <a
                href={`#${h.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(h.id);
                  if (el) {
                    window.scrollTo({ top: el.offsetTop - 110, behavior: 'smooth' });
                    setActiveId(h.id);
                  }
                }}
                className={`block leading-snug transition-all duration-200 font-medium ${
                  activeId === h.id
                    ? 'text-blue-600 dark:text-blue-400 font-bold translate-x-1'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:translate-x-1'
                }`}
                style={{
                  fontSize: h.level === 2 ? '1.05rem' : '0.95rem',
                  fontWeight: h.level === 2 ? 700 : 600,
                }}
              >
                {h.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* ✅ Section Count */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5">
        <p className="text-[11px] text-slate-400 flex items-center gap-2">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
          {headings.length} sections
        </p>
      </div>
    </div>
  );
};

export default BlogTableOfContents;
