import React from 'react';
import { Lock } from 'lucide-react';

/** Renders a real Blender 5.3 baked 3D metallic/emissive Skill Emblem PNG. */
export const SkillIcon: React.FC<{
  skillId?: string;
  name?: string;
  size?: number;
  color?: string;
  locked?: boolean;
}> = ({ skillId, size = 24, locked = false }) => {
  if (locked) {
    return (
      <div style={{ position: 'relative', width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        {skillId && (
          <img
            src={`assets/baked/icons/skills/${skillId}.webp`}
            alt={skillId}
            style={{ width: size, height: size, objectFit: 'contain', filter: 'grayscale(1) brightness(0.45)' }}
          />
        )}
        <Lock size={Math.max(10, Math.round(size * 0.52))} color="#94a3b8" style={{ position: 'absolute' }} />
      </div>
    );
  }
  return (
    <img
      src={`assets/baked/icons/skills/${skillId ?? 'asteroid_mining'}.webp`}
      alt={skillId ?? 'skill'}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.65))',
        flexShrink: 0,
      }}
    />
  );
};

/** Renders a real Blender 5.3 baked 3D Navigation or Ship-Slot System Icon PNG. */
export const NavBakedIcon: React.FC<{ id: string; size?: number }> = ({ id, size = 22 }) => (
  <img
    src={`assets/baked/icons/nav/${id}.webp`}
    alt={id}
    style={{
      width: size,
      height: size,
      objectFit: 'contain',
      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.65))',
      flexShrink: 0,
    }}
  />
);

/** Renders a real Blender 5.3 baked 3D Item / Resource / Blueprint Icon PNG. */
export const ItemBakedIcon: React.FC<{ itemId: string; size?: number }> = ({ itemId, size = 24 }) => (
  <img
    src={`assets/baked/icons/items/${itemId}.webp`}
    alt={itemId}
    style={{
      width: size,
      height: size,
      objectFit: 'contain',
      filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.7))',
      flexShrink: 0,
    }}
  />
);
