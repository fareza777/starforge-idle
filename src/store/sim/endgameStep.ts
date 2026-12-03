import { computeStrongholdStats } from '../../data/phase5Stronghold';
import {
  computeMegastructureBonuses,
  getProtocolRewardMult,
} from '../../data/phase6Endgame';
import { EndlessDefenseState } from '../../types/game';
import { grantSkillXp, pushPopup, SimContext, SimDraft } from './draft';
import type { StepEnv } from './skillStep';

export function createEndlessDefenseWave(
  wave: number,
  citadelMaxHp: number,
  citadelMaxShield: number,
  prev?: EndlessDefenseState | null
): EndlessDefenseState {
  const scale = Math.pow(1.24, Math.max(0, wave - 1));
  const enemiesTotal = Math.min(14, 4 + Math.floor(wave * 0.6));
  const enemyMaxHp = Math.round(480 * scale);
  const enemyDps = Number((34 * Math.pow(1.20, Math.max(0, wave - 1))).toFixed(1));
  return {
    wave,
    enemiesRemaining: enemiesTotal,
    enemiesTotal,
    enemyHp: enemyMaxHp,
    enemyMaxHp,
    enemyDps,
    citadelHp: prev ? Math.min(citadelMaxHp, prev.citadelHp + Math.round(citadelMaxHp * 0.08)) : citadelMaxHp,
    citadelMaxHp,
    citadelShield: prev ? Math.min(citadelMaxShield, prev.citadelShield + Math.round(citadelMaxShield * 0.25)) : citadelMaxShield,
    citadelMaxShield,
    overchargeUntil: prev?.overchargeUntil ?? 0,
    overchargeReadyAt: prev?.overchargeReadyAt ?? 0,
    barrageReadyAt: prev?.barrageReadyAt ?? 0,
    creditsEarned: prev?.creditsEarned ?? 0,
    coresEarned: prev?.coresEarned ?? 0,
  };
}

export function computeCitadelPower(d: SimDraft, env: StepEnv) {
  const mega = computeMegastructureBonuses(d.endgame?.megastructures);
  let strongholdDps = 0;
  let strongholdShield = 0;
  for (const col of Object.values(d.stronghold?.colonies ?? {})) {
    if (!col.landed) continue;
    const st = computeStrongholdStats(col, env.nowMs, 1.0);
    strongholdDps += st.defenseDps;
    strongholdShield += st.maxShield;
  }
  const flagshipDps = env.shipStats.attackPower / Math.max(0.5, env.shipStats.attackInterval);
  const citadelDps = Math.round((flagshipDps * 1.45 + strongholdDps * 1.2 + 35) * (1 + mega.attackPct + mega.totalStages * 0.06));
  const citadelMaxHp = Math.round((env.shipStats.maxHp * 2.4 + 650) * (1 + mega.hpPct));
  const citadelMaxShield = Math.round((env.shipStats.maxShield * 2.2 + strongholdShield * 1.3 + 420) * (1 + mega.shieldPct));
  return { citadelDps, citadelMaxHp, citadelMaxShield };
}

/** Real-time Endless Orbital Defense survival wave step for the Starforge Citadel. */
export function stepEndgame(d: SimDraft, ctx: SimContext, env: StepEnv): void {
  const eg = d.endgame;
  if (!eg?.activeEndless) return;

  const { citadelDps, citadelMaxHp, citadelMaxShield } = computeCitadelPower(d, env);
  const cur = { ...eg.activeEndless, citadelMaxHp, citadelMaxShield };
  const overchargeMult = cur.overchargeUntil > env.nowMs ? 1.5 : 1.0;
  const dmg = citadelDps * overchargeMult * env.dtSec;

  cur.enemyHp -= dmg;
  if (cur.enemyHp <= 0) {
    cur.enemiesRemaining = Math.max(0, cur.enemiesRemaining - 1);
    cur.enemyHp = cur.enemiesRemaining > 0 ? cur.enemyMaxHp : 0;
  }

  // Wave cleared!
  if (cur.enemiesRemaining <= 0) {
    const clearedWave = cur.wave;
    const protoMult = getProtocolRewardMult(eg.activeProtocols);
    const waveCr = Math.round(35 * Math.pow(1.14, clearedWave - 1) * protoMult);
    d.credits += waveCr;
    d.stats = { ...d.stats, totalCreditsEarned: d.stats.totalCreditsEarned + waveCr };
    cur.creditsEarned += waveCr;
    grantSkillXp(d, ctx, 'tactical_command', Math.round(40 * Math.pow(1.12, clearedWave - 1)), env.nowMs);

    let nextMasteryCores = eg.masteryCoresTotal;
    let nextMilestoneClaimed = eg.endlessMilestoneClaimed;
    if (clearedWave % 5 === 0 && clearedWave > eg.endlessMilestoneClaimed) {
      const bonusCores = Math.max(1, Math.round(1 * protoMult));
      nextMasteryCores += bonusCores;
      nextMilestoneClaimed = clearedWave;
      cur.coresEarned += bonusCores;
      const qp = Math.max(1, Math.round((1 + Math.floor(clearedWave / 10)) * protoMult));
      d.quantumPoints = (d.quantumPoints ?? 0) + qp;
      pushPopup(
        d,
        ctx,
        `CITADEL WAVE ${clearedWave} MILESTONE! +${bonusCores} Mastery Core & +${waveCr.toLocaleString()} CR (+${qp} QP bonus)!`,
        '#f6c445',
        env.nowMs,
        5
      );
    } else if (!ctx.silent) {
      pushPopup(d, ctx, `ENDLESS WAVE ${clearedWave} CLEARED! +${waveCr.toLocaleString()} CR`, '#38bdf8', env.nowMs, 3);
    }

    const nextWave = createEndlessDefenseWave(clearedWave + 1, citadelMaxHp, citadelMaxShield, cur);
    d.endgame = {
      ...eg,
      endlessBestWave: Math.max(eg.endlessBestWave, clearedWave),
      endlessMilestoneClaimed: nextMilestoneClaimed,
      masteryCoresTotal: nextMasteryCores,
      activeEndless: nextWave,
    };
    return;
  }

  // Hostile fleet fires at Starforge Citadel shields then hull
  const shieldRegen = citadelMaxShield * 0.014 * env.dtSec;
  const incoming = cur.enemyDps * env.dtSec;
  const netShield = cur.citadelShield + shieldRegen - incoming;
  if (netShield >= 0) {
    cur.citadelShield = Math.min(citadelMaxShield, netShield);
  } else {
    cur.citadelShield = 0;
    cur.citadelHp = Math.max(0, cur.citadelHp + netShield);
  }

  if (cur.citadelHp <= 0) {
    const best = Math.max(eg.endlessBestWave, cur.wave - 1);
    pushPopup(
      d,
      ctx,
      `ENDLESS DEFENSE CONCLUDED AT WAVE ${cur.wave} (Best: Wave ${best}, Earned: +${cur.creditsEarned.toLocaleString()} CR)`,
      '#f45b69',
      env.nowMs,
      5
    );
    d.endgame = {
      ...eg,
      endlessBestWave: best,
      activeEndless: null,
    };
    return;
  }

  d.endgame = {
    ...eg,
    activeEndless: cur,
  };
}
