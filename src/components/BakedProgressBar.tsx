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
          gap: 8,
          padding: '0 10px',
          fontSize: Math.max(10.5, Math.min(13, Math.round(height * 0.56))),
          fontWeight: 700,
          color: '#ffffff',
          textShadow: '0 1px 4px rgba(0,0,0,0.95)',
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {label ?? `${pct}%`}
        </span>
        {rightLabel && (
          <span style={{ opacity: 0.96, flexShrink: 0, whiteSpace: 'nowrap' }}>
            {rightLabel}
          </span>
        )}
      </div>
    </div>
  );
};
