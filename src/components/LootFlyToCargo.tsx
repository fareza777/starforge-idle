import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

const FLIGHT_MS = 720;
const MAX_IN_FLIGHT = 4;

/**
 * Every harvested item visibly flies from the skill stage into the Cargo button in the header,
 * which pops on arrival — the "loot goes into the hold" feedback loop.
 */
export function LootFlyToCargo() {
  const layerRef = useRef<HTMLDivElement>(null);
  const seen = useRef(new Set<string>());

  useEffect(() => {
    // Ignore drops that existed before mount
    for (const d of useGameStore.getState().stageLootDrops) seen.current.add(d.id);
    let inFlight = 0;

    return useGameStore.subscribe((st, prev) => {
      if (st.stageLootDrops === prev.stageLootDrops) return;
      const layer = layerRef.current;
      const source = document.querySelector('[data-loot-source="skill-stage"]');
      const target = document.querySelector('[data-nav-anchor="cargo"]');
      for (const d of st.stageLootDrops) {
        if (seen.current.has(d.id)) continue;
        seen.current.add(d.id);
        if (!layer || !source || !target || !d.itemId || d.source !== 'skill' || inFlight >= MAX_IN_FLIGHT) continue;
        const from = source.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        const sx = from.left + from.width * 0.68;
        const sy = from.top + from.height * 0.45;
        const tx = to.left + 18;
        const ty = to.top + to.height / 2;

        const icon = document.createElement('img');
        icon.src = `assets/baked/icons/items/${d.itemId}.webp`;
        icon.alt = '';
        icon.className = 'loot-fly-icon';
        icon.style.left = `${sx}px`;
        icon.style.top = `${sy}px`;
        icon.style.filter = `drop-shadow(0 0 8px ${d.color})`;
        layer.appendChild(icon);
        inFlight += 1;

        const dx = tx - sx;
        const dy = ty - sy;
        const anim = icon.animate(
          [
            { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
            { transform: `translate(calc(-50% + ${dx * 0.25}px), calc(-50% + ${dy * 0.1 - 60}px)) scale(1.25)`, opacity: 1, offset: 0.3 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.45)`, opacity: 0.9 },
          ],
          { duration: FLIGHT_MS, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }
        );
        anim.onfinish = () => {
          icon.remove();
          inFlight -= 1;
          target.animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', filter: `drop-shadow(0 0 10px ${d.color})` }, { transform: 'scale(1)' }],
            { duration: 260, easing: 'ease-out' }
          );
        };
      }
      if (seen.current.size > 400) seen.current = new Set(st.stageLootDrops.map((x) => x.id));
    });
  }, []);

  return <div ref={layerRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 60 }} />;
}
