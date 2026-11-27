// 증량 제안, 개인 최고 기록(PR), 추정 1RM 계산
import Dexie from './vendor/dexie.mjs';
import { db, getLastPerformance } from './db.js';
import { toUnit, fromUnit, fmtWeight, fmtNum } from './util.js';

/** Epley 공식: 1RM = 무게 × (1 + 횟수/30) */
export function epley(weightKg, reps) {
  if (!weightKg || !reps) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export const round1 = (n) => Math.round(n * 10) / 10;
const roundTo = (n, step) => Math.round(n / step) * step;

export const DEFAULT_TARGET_REPS = 10;

/** 보조(Assisted) 운동: 무게가 '도움받는 무게'라서 낮을수록 잘한 것 */
export const isAssisted = (ex) => /assisted|어시스트/i.test(ex?.name ?? '');

/**
 * 증량 제안: 지난번에 모든 세트가 목표 횟수를 채웠으면 '최고 무게 + 증량 폭'을 제안
 * 목표 횟수는 지난번 루틴 목표 → 이번 루틴 목표 → 운동별 기본 목표(기본 10회) 순으로 사용
 */
export async function progressionFor(entry, ex, workout) {
  if (!ex || ex.repUnit === 'sec') return null;
  const last = await getLastPerformance(entry.exerciseId, workout.id, workout.date);
  if (!last || !last.sets.length) return null;
  const lastEntry = await db.entries.get(last.sets[0].entryId);
  const target = lastEntry?.targetReps ?? entry.targetReps ?? ex.targetReps ?? DEFAULT_TARGET_REPS;
  const targetSets = lastEntry?.targetSets ?? 0;
  const sets = last.sets;
  if (sets.length < targetSets) return null;
  if (isAssisted(ex)) return assistedProgression(sets, ex, target, last.date);
  const topSet = sets.reduce((a, b) => ((b.weightKg || 0) > (a.weightKg || 0) ? b : a));
  const top = topSet.weightKg || 0;
  if (top <= 0) return null; // 맨몸 운동은 제안하지 않음
  if (!sets.every((s) => s.reps >= target)) return null;
  // 지난번에 쓴 단위 기준으로 증량 (kg는 증량 폭, lb는 lb 증량 폭)
  const unit = topSet.unit || 'kg';
  if (unit === 'lb') {
    const toLb = roundTo(toUnit(top, 'lb') + (ex.incrementLb || 5), 0.5);
    return { fromKg: top, toKg: fromUnit(toLb, 'lb'), toValue: toLb, unit, target, lastDate: last.date };
  }
  const toKg = roundTo(top + (ex.incrementKg || 2.5), 0.25);
  return { fromKg: top, toKg, toValue: toKg, unit, target, lastDate: last.date };
}

/**
 * 보조 운동의 증량 제안 = 보조 무게 줄이기.
 * 지난번 가장 가벼운(가장 어려운) 세트 기준으로 '증량 폭'만큼 뺀 무게를 제안. 0 이하가 되면 맨몸(0kg).
 */
function assistedProgression(sets, ex, target, lastDate) {
  const weighted = sets.filter((s) => (s.weightKg || 0) > 0);
  if (!weighted.length) return null; // 이미 맨몸으로 하고 있음
  if (!sets.every((s) => s.reps >= target)) return null;
  const lowSet = weighted.reduce((a, b) => (b.weightKg < a.weightKg ? b : a));
  const low = lowSet.weightKg;
  const unit = lowSet.unit || 'kg';
  if (unit === 'lb') {
    const toLb = Math.max(0, roundTo(toUnit(low, 'lb') - (ex.incrementLb || 5), 0.5));
    return { fromKg: low, toKg: fromUnit(toLb, 'lb'), toValue: toLb, unit, target, lastDate, assisted: true };
  }
  const toKg = Math.max(0, roundTo(low - (ex.incrementKg || 2.5), 0.25));
  return { fromKg: low, toKg, toValue: toKg, unit, target, lastDate, assisted: true };
}

/** 세트 완료 시 개인 최고 기록인지 확인 (첫 기록은 제외) */
export async function checkPR(set, ex) {
  const prev = await db.sets
    .where('[exerciseId+date]')
    .between([set.exerciseId, Dexie.minKey], [set.exerciseId, Dexie.maxKey])
    .filter((s) => s.done && s.id !== set.id)
    .toArray();
  // 처음 하는 운동(예전 운동일의 기록이 없음)은 알리지 않음
  if (!prev.some((s) => s.workoutId !== set.workoutId)) return null;
  const name = ex?.name ?? '';
  if (isAssisted(ex)) {
    // 보조 운동: 보조 무게가 지금까지보다 낮으면 최고 기록, 같은 최저 무게에서 횟수가 늘어도 기록
    const w = set.weightKg || 0;
    const u = set.unit || 'kg';
    const minW = Math.min(...prev.map((s) => s.weightKg || 0));
    if (w < minW - 0.01) return { kind: w === 0 ? '첫 맨몸 성공' : '최저 보조 무게', text: `${name} ${fmtWeight(w, u)}` };
    if (w <= minW + 0.01) {
      const maxR = Math.max(...prev.filter((s) => (s.weightKg || 0) <= minW + 0.01).map((s) => s.reps || 0));
      if (set.reps > maxR) return { kind: '최고 횟수', text: `${name} ${fmtWeight(w, u)} × ${set.reps}회` };
    }
    return null;
  }
  if ((set.weightKg || 0) > 0) {
    const maxW = Math.max(...prev.map((s) => s.weightKg || 0));
    const u = set.unit || 'kg';
    if (set.weightKg > maxW + 0.01) return { kind: '최고 무게', text: `${name} ${fmtWeight(set.weightKg, u)}` };
    const maxE = Math.max(...prev.map((s) => epley(s.weightKg, s.reps)));
    const e = epley(set.weightKg, set.reps);
    if (e > maxE + 0.05) return { kind: '추정 1RM', text: `${name} ${fmtNum(round1(toUnit(e, u)))}${u}` };
  } else {
    const bw = prev.filter((s) => !s.weightKg);
    if (!bw.length) return null;
    const maxR = Math.max(...bw.map((s) => s.reps || 0));
    if (set.reps > maxR) return { kind: '최고 횟수', text: `${name} ${set.reps}${ex?.repUnit === 'sec' ? '초' : '회'}` };
  }
  return null;
}

/** 가장 많이 나온 값 (같으면 큰 값) */
export function mode(nums) {
  const c = {};
  for (const n of nums) c[n] = (c[n] || 0) + 1;
  return Number(Object.keys(c).sort((a, b) => c[b] - c[a] || b - a)[0]);
}
