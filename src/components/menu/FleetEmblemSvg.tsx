import React from 'react';
import { FleetEmblemId } from '../../types/game';

interface FleetEmblemSvgProps {
  emblem: FleetEmblemId;
  size?: number;
  color?: string;
}

/** Pure geometric & aerospace insignia (strictly zero faces or living creatures). */
export const FleetEmblemSvg: React.FC<FleetEmblemSvgProps> = ({ emblem, size = 28, color = '#38bdf8' }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      {emblem === 'horizon_delta' && (
        <>
          <polygon points="20,4 35,33 20,26 5,33" stroke={color} strokeWidth="2.4" fill={`${color}26`} strokeLinejoin="round" />
          <line x1="20" y1="8" x2="20" y2="26" stroke="#ffffff" strokeWidth="1.8" />
          <circle cx="20" cy="20" r="2.6" fill="#ffffff" />
        </>
      )}
      {emblem === 'aegis_hex' && (
        <>
          <polygon points="20,4 34,12 34,28 20,36 6,28 6,12" stroke={color} strokeWidth="2.4" fill={`${color}22`} strokeLinejoin="round" />
          <polygon points="20,10 28,15 28,25 20,30 12,25 12,15" stroke="#ffffff" strokeWidth="1.6" fill="none" />
          <circle cx="20" cy="20" r="3" fill={color} />
        </>
      )}
      {emblem === 'starforge_ring' && (
        <>
          <circle cx="20" cy="20" r="14" stroke={color} strokeWidth="2.3" fill={`${color}18`} />
          <circle cx="20" cy="20" r="7" stroke="#ffffff" strokeWidth="1.8" />
          <line x1="20" y1="3" x2="20" y2="11" stroke={color} strokeWidth="2.2" />
          <line x1="20" y1="29" x2="20" y2="37" stroke={color} strokeWidth="2.2" />
          <line x1="3" y1="20" x2="11" y2="20" stroke={color} strokeWidth="2.2" />
          <line x1="29" y1="20" x2="37" y2="20" stroke={color} strokeWidth="2.2" />
        </>
      )}
      {emblem === 'vector_chevron' && (
        <>
          <polyline points="7,24 20,9 33,24" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="11,31 20,20 29,31" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="20,27 24,33 16,33" fill={color} />
        </>
      )}
      {emblem === 'orbital_compass' && (
        <>
          <circle cx="20" cy="20" r="13" stroke={color} strokeWidth="2" strokeDasharray="5 3" />
          <polygon points="20,5 24,16 35,20 24,24 20,35 16,24 5,20 16,16" stroke={color} strokeWidth="1.8" fill={`${color}2c`} strokeLinejoin="round" />
          <circle cx="20" cy="20" r="2.6" fill="#ffffff" />
        </>
      )}
      {emblem === 'quantum_prism' && (
        <>
          <polygon points="20,4 35,20 20,36 5,20" stroke={color} strokeWidth="2.3" fill={`${color}20`} strokeLinejoin="round" />
          <polygon points="20,11 28,20 20,29 12,20" stroke="#ffffff" strokeWidth="1.7" fill={`${color}38`} strokeLinejoin="round" />
          <line x1="5" y1="20" x2="35" y2="20" stroke={`${color}99`} strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
};
