import React, { useMemo } from 'react';

const SnowEffect: React.FC = () => {
  const snowflakes = useMemo(() => {
    return Array.from({ length: 60 }).map((_, index) => ({
      id: index,
      left: `${Math.random() * 100}%`,
      animationDuration: `${Math.random() * 5 + 6}s`,
      animationDelay: `${Math.random() * -10}s`,
      opacity: Math.random() * 0.5 + 0.3,
      size: `${Math.random() * 3 + 2}px`,
    }));
  }, []);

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
          background: #ffffff;
          border-radius: 50%;
          box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
          animation-name: snow-fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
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
            className="snowflake"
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
