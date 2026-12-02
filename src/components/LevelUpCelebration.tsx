import { useEffect } from 'react';
import { SKILL_MAP } from '../data/skills';
import { useGameStore } from '../store/useGameStore';
import { SkillIcon } from './SkillIcon';

const SHOW_MS = 2600;

/** Non-blocking rank-up celebration: screen flash, rising rank badge and a light sweep. */
export function LevelUpCelebration() {
  const ev = useGameStore((s) => s.levelUpEvent);
  const dismiss = useGameStore((s) => s.dismissLevelUp);

  useEffect(() => {
    if (!ev) return;
    const t = window.setTimeout(dismiss, SHOW_MS);
    return () => window.clearTimeout(t);
  }, [ev, dismiss]);

  if (!ev) return null;
  const skill = SKILL_MAP[ev.skillId];
  if (!skill) return null;
  const milestone = ev.level % 10 === 0;

  return (
    <div key={ev.id} className="levelup-root" style={{ ['--lv-accent' as string]: skill.accent }}>
      <div className="levelup-flash" />
      <div className="levelup-card">
        <div className="levelup-rays" />
        <SkillIcon skillId={skill.id} size={54} />
        <div>
          <div className="font-display levelup-title">{milestone ? 'MILESTONE RANK' : 'RANK UP'}</div>
          <div className="levelup-skill">{skill.name}</div>
        </div>
        <div className="levelup-badge font-display">{ev.level}</div>
      </div>
    </div>
  );
}
