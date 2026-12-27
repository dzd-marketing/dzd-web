import React, { useLayoutEffect, useRef } from "react";

// Reveal the measured height of formatted text so wrapped lines work at any
// screen width. The soft, blurred edge follows the growing content.
export function LineReveal({ children }: { children: React.ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = frame.current;
    const inner = content.current;
    if (!box || !inner) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let shown = 0;
    let target = 0;
    let animation = 0;
    let previousTime = 0;
    let disposed = false;

    const finish = () => {
      if (animation) cancelAnimationFrame(animation);
      animation = 0;
      previousTime = 0;
      shown = target;
      box.style.height = "auto";
      box.dataset.revealing = "false";
    };
    const tick = (time: number) => {
      if (disposed) return;
      const elapsed = previousTime ? Math.min(32, time - previousTime) : 16;
      previousTime = time;
      const remaining = target - shown;
      // About one visual line per 100 ms, with a cap on long replies.
      const step = Math.max(0.23, remaining / 2400) * elapsed;
      const scroll = box.closest<HTMLElement>("[data-dzd-message-scroll]");
      const follow = scroll && scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 48;
      shown = Math.min(target, shown + step);
      box.style.height = shown + "px";
      if (follow && scroll) scroll.scrollTop = scroll.scrollHeight;
      if (shown >= target - 0.5) { finish(); return; }
      animation = requestAnimationFrame(tick);
    };
    const measure = () => {
      if (disposed) return;
      const next = inner.getBoundingClientRect().height;
      if (next === target) return;
      target = next;
      if (motion.matches || target <= shown) { finish(); return; }
      box.dataset.revealing = "true";
      box.style.height = shown + "px";
      if (!animation) animation = requestAnimationFrame(tick);
    };
    const onMotion = () => { if (motion.matches) finish(); };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(inner);
    window.addEventListener("resize", measure);
    motion.addEventListener("change", onMotion);
    return () => {
      disposed = true;
      if (animation) cancelAnimationFrame(animation);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      motion.removeEventListener("change", onMotion);
      box.style.height = "";
      delete box.dataset.revealing;
    };
  }, []);

  return <div ref={frame} className="dzd-line-reveal">
    <div ref={content} className="dzd-line-reveal-content">{children}</div>
  </div>;
}
