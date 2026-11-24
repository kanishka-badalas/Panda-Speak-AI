import React from 'react';

interface ProgressBarProps {
  progress: number; // 0 to 100
  color?: 'green' | 'blue' | 'orange' | 'yellow';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color = 'green',
  className = '',
}) => {
  const clamped = Math.min(100, Math.max(0, progress));

  const colorMap = {
    green: 'bg-panda-green',
    blue: 'bg-panda-blue',
    orange: 'bg-panda-orange',
    yellow: 'bg-panda-yellow',
  };

  return (
    <div className={`relative h-4 w-full rounded-full bg-panda-card border-2 border-panda-border overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ease-out relative ${colorMap[color]}`}
        style={{ width: `${clamped}%` }}
      >
        {/* Gloss highlight on top half */}
        <div className="absolute inset-x-2 top-0.5 h-1 rounded-full bg-white/30" />
      </div>
    </div>
  );
};

