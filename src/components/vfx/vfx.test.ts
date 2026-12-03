import { describe, expect, it } from 'vitest';
import { CameraRig } from './camera';
import { ParticleSystem } from './particles';
import { SHEETS, frameIndex, frameRect } from './atlas';
import { fx } from './effects';

describe('CameraRig', () => {
  it('clamps trauma to 1 and produces no shake at rest', () => {
    const cam = new CameraRig({ seed: 3, maxOffset: 10, maxRoll: 0.02 });
    expect(cam.shake()).toEqual({ x: 0, y: 0, roll: 0 });
    cam.addTrauma(0.7);
    cam.addTrauma(0.7);
    expect(cam.trauma).toBe(1);
  });

  it('keeps shake within maxOffset and decays trauma back to zero', () => {
    const cam = new CameraRig({ seed: 1, maxOffset: 10, maxRoll: 0.02 });
    cam.addTrauma(1);
    for (let i = 0; i < 30; i++) {
      cam.step(1 / 60);
      const s = cam.shake();
      expect(Math.abs(s.x)).toBeLessThanOrEqual(10);
      expect(Math.abs(s.y)).toBeLessThanOrEqual(10);
      expect(Math.abs(s.roll)).toBeLessThanOrEqual(0.02);
    }
    for (let i = 0; i < 180; i++) cam.step(1 / 60);
    expect(cam.trauma).toBe(0);
  });

  it('slows time during hit-stop, then returns to full speed', () => {
    const cam = new CameraRig({ seed: 1 });
    cam.hitStop(0.1);
    expect(cam.step(1 / 60)).toBeLessThan(0.2);
    for (let i = 0; i < 10; i++) cam.step(1 / 60);
    expect(cam.step(1 / 60)).toBe(1);
  });

  it('zoom punch takes the strongest request and eases back to 1', () => {
    const cam = new CameraRig({ seed: 1 });
    cam.punch(0.04);
    cam.punch(0.02);
    expect(cam.zoom()).toBeCloseTo(1.04, 5);
    for (let i = 0; i < 120; i++) cam.step(1 / 60);
    expect(cam.zoom()).toBeLessThan(1.002);
  });
});

describe('ParticleSystem', () => {
  it('ages particles out and applies drag', () => {
    const ps = new ParticleSystem(16);
    ps.spawn({ kind: 'spark', x: 0, y: 0, vx: 100, vy: 0, life: 0.5, size: 2, drag: 4 });
    ps.update(0.1);
    const p = ps.alive()[0];
    expect(p.x).toBeGreaterThan(0);
    expect(p.vx).toBeLessThan(100);
    ps.update(0.5);
    expect(ps.count).toBe(0);
  });

  it('never exceeds capacity; cosmetic particles yield to hero effects', () => {
    const ps = new ParticleSystem(4);
    for (let i = 0; i < 4; i++) ps.spawn({ kind: 'ember', x: 0, y: 0, life: 1, size: 1 });
    expect(ps.spawn({ kind: 'ember', x: 0, y: 0, life: 1, size: 1 })).toBe(false);
    expect(ps.spawn({ kind: 'flipbook', sheet: 'explosion_a', x: 0, y: 0, life: 1, size: 50 })).toBe(true);
    expect(ps.count).toBe(4);
    expect(ps.alive().some((p) => p.kind === 'flipbook')).toBe(true);
  });

  it('reports normalised progress for drawing', () => {
    const ps = new ParticleSystem(4);
    ps.spawn({ kind: 'smoke', x: 0, y: 0, life: 2, size: 10, growth: 2 });
    ps.update(1);
    const p = ps.alive()[0];
    expect(p.age / p.life).toBeCloseTo(0.5, 5);
    expect(p.size).toBeGreaterThan(10);
  });
});

describe('atlas frames', () => {
  it('maps progress to a clamped frame index', () => {
    const def = SHEETS.explosion_a;
    expect(frameIndex(def, 0)).toBe(0);
    expect(frameIndex(def, 1)).toBe(def.frames - 1);
    expect(frameIndex(def, 2)).toBe(def.frames - 1);
    expect(frameIndex(def, -1)).toBe(0);
  });

  it('computes the source rect inside the sheet grid', () => {
    const def = SHEETS.explosion_a; // 6x6
    expect(frameRect(def, 7, 960, 960)).toEqual({ sx: 160, sy: 160, sw: 160, sh: 160 });
  });
});

describe('fx composites', () => {
  it('explosion layers a flipbook fireball, shockwave and debris', () => {
    const ps = new ParticleSystem(200);
    fx.explosion(ps, 100, 100, { scale: 1, debris: true });
    const kinds = new Set(ps.alive().map((p) => p.kind));
    expect(kinds.has('flipbook')).toBe(true);
    expect(kinds.has('debris')).toBe(true);
    expect(ps.alive().some((p) => p.sheet === 'shockwave')).toBe(true);
  });

  it('impact sparks spray back against the incoming direction', () => {
    const ps = new ParticleSystem(200);
    // shot travelling +x hits at (0,0): sparks should fly mostly toward -x
    fx.impact(ps, 0, 0, { color: '#38bdf8', dirX: 1, dirY: 0, scale: 1 });
    const sparks = ps.alive().filter((p) => p.kind === 'spark');
    expect(sparks.length).toBeGreaterThan(3);
    const meanVx = sparks.reduce((a, p) => a + p.vx, 0) / sparks.length;
    expect(meanVx).toBeLessThan(0);
  });

  it('death chain staggers several blasts over time within the pool budget', () => {
    const ps = new ParticleSystem(120);
    fx.deathChain(ps, 0, 0, 60, { scale: 1 });
    expect(ps.count).toBeLessThanOrEqual(120);
    const delays = ps.alive().filter((p) => p.kind === 'flipbook').map((p) => p.delay);
    expect(new Set(delays.map((d) => d.toFixed(2))).size).toBeGreaterThan(2);
  });
});
