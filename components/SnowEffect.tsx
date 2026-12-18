import React, { useMemo } from 'react';

interface SnowEffectProps {
  theme?: string; // 'dark' | 'light'
}

const SnowEffect: React.FC<SnowEffectProps> = ({ theme = 'dark' }) => {
  const isDark = theme === 'dark';

  const snowflakes = useMemo(() => {
    return Array.from({ length: 60 }).map((_, index) => ({
      id: index,
      left: `${Math.random() * 100}%`,
      animationDuration: `${Math.random() * 5 + 6}s`,
      animationDelay: `${Math.random() * -10}s`,
      opacity: isDark ? Math.random() * 0.5 + 0.3 : Math.random() * 0.5 + 0.4,
      size: `${Math.random() * 3 + 2}px`,
    }));
  }, [isDark]);

  return (
    <>
      <style>{`
        .snow-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          pointer-events: none;
          z-index: 9999;
          overflow: hidden;
        }

        .snowflake {
          position: absolute;
          top: -10px;
          border-radius: 50%;
          animation-name: snow-fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }

        /* Dark mode: සුදු හිම + glow */
        .snowflake.dark-flake {
          background: #ffffff;
          box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
        }

        /* Light mode: නිල්-අළු හිම + shadow එකක් */
        .snowflake.light-flake {
          background: #64748b; /* slate-500 */
          box-shadow: 0 0 4px rgba(59, 130, 246, 0.6); /* blue glow */
        }

        @keyframes snow-fall {
          0% {
            transform: translateY(-10px) translateX(0px);
          }
          50% {
            transform: translateY(50vh) translateX(25px);
          }
          100% {
            transform: translateY(105vh) translateX(-25px);
          }
        }
      `}</style>

      <div className="snow-container">
        {snowflakes.map((flake) => (
          <div
            key={flake.id}
            className={`snowflake ${isDark ? 'dark-flake' : 'light-flake'}`}
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDuration: flake.animationDuration,
              animationDelay: flake.animationDelay,
            }}
          />
        ))}
      </div>
    </>
  );
};

export default SnowEffect;
