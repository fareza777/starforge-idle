import React from 'react';

interface BakedProgressBarProps {
  progress: number;
  isCompletePulse?: boolean;
  color?: string;
  label?: string;
  rightLabel?: string;
  height?: number;
}

export const BakedProgressBar: React.FC<BakedProgressBarProps> = ({
  progress,
  isCompletePulse = false,
  color = '#38bdf8',
  label,
  rightLabel,
  height = 26,
}) => {
  const clamped = isCompletePulse ? 1 : Math.max(0, Math.min(1, progress));
  const pct = (clamped * 100).toFixed(1);

  return (
    <div className="baked-progress-shell" style={{ height }}>
      <div
        className={`baked-progress-fill ${isCompletePulse ? 'pulse-complete' : ''}`}
        style={{
          width: `${pct}%`,
          background: isCompletePulse
            ? `linear-gradient(90deg, ${color}, #ffffff)`
            : `linear-gradient(90deg, ${color}dd, ${color})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          fontSize: 13.5,
          fontWeight: 800,
          color: '#ffffff',
          textShadow: '0 1px 4px rgba(0,0,0,0.95)',
          pointerEvents: 'none',
        }}
      >
        <span>{label ?? `${pct}%`}</span>
        {rightLabel && <span style={{ opacity: 0.96 }}>{rightLabel}</span>}
      </div>
    </div>
  );
};
