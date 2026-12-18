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
  );
};

export default SnowEffect;
