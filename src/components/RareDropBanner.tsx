import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ItemBakedIcon } from './SkillIcon';

export const RareDropBanner: React.FC = () => {
  const banner = useGameStore((s) => s.rareDropBanner);
  const dismiss = useGameStore((s) => s.dismissRareDropBanner);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!banner || !cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { y: 36, scale: 0.90, opacity: 0 },
      { y: 0, scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(1.5)' }
    );
  }, [banner?.id]);

  if (!banner) return null;

  const auraColor =
    banner.rarity === 'legendary'
      ? 'rgba(229, 185, 76, 0.55)'
      : banner.rarity === 'epic'
      ? 'rgba(168, 85, 247, 0.52)'
      : 'rgba(56, 189, 248, 0.48)';

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 54,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 60,
        pointerEvents: 'auto',
      }}
    >
      <div
        ref={cardRef}
        className="rare-drop-card"
        onClick={dismiss}
        style={{
          width: 440,
          minHeight: 84,
          padding: '14px 26px',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          cursor: 'pointer',
          filter: `drop-shadow(0 0 22px ${auraColor}) drop-shadow(0 12px 24px rgba(0,0,0,0.7))`,
        }}
      >
        <div className="rare-drop-sheen" />
        <div
          style={{
            width: 50,
            height: 50,
            borderRadius: 8,
            background: `radial-gradient(circle, ${banner.color}38, rgba(9,13,22,0.9))`,
            border: `1px solid ${banner.color}99`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: `0 0 16px ${banner.color}55`,
          }}
        >
          {banner.itemId ? <ItemBakedIcon itemId={banner.itemId} size={38} /> : <Sparkles size={22} color={banner.color} />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            className="font-display"
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: banner.color,
            }}
          >
            {banner.rarity} DISCOVERY ACQUIRED
          </div>
          <div
            className="font-display"
            style={{
              fontSize: 19,
              fontWeight: 700,
              color: '#f8fafc',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            +{banner.qty} {banner.title}
          </div>
            <div style={{ fontSize: 12.5, color: '#cbd5e1', opacity: 0.92 }}>{banner.subtitle}</div>
        </div>
        <X size={15} color="#94a3b8" />
      </div>
    </div>
  );
};
