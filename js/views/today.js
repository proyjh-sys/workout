// ① 오늘 탭
import { html, useState } from '../vendor/preact-htm.mjs';
import { DailyPanel, WeeklyGoalCard, bodyText, conditionText } from './daily.js';
import {
  db, useLive, useExercises, createWorkout, lastWorkoutBefore, loadWorkoutDetails, getSetting, countWorkoutDays, DEFAULT_PROTEIN_GOAL,
} from '../db.js';
import { go, setTab } from '../ui.js';
import { todayStr, fmtDate, daysBetween, fmtNum } from '../util.js';
import { WorkoutSummary } from '../components.js';
import { useBackupStatus } from '../backup.js';

export async function startStrength(date = todayStr()) {
  const existing = (await db.workouts.where('date').equals(date).toArray()).find((w) => w.type === 'strength');
  const w = existing ?? (await createWorkout('strength', date));
  go({ name: 'strength', workoutId: w.id });
}

export function startCardio(date = todayStr()) {
  go({ name: 'cardio', date });
}

export function startProtein(date = todayStr()) {
  go({ name: 'protein', date });
}

export function openWorkout(w) {
  if (w.type === 'strength') go({ name: 'strength', workoutId: w.id });
  else go({ name: 'cardio', workoutId: w.id, date: w.date });
}

export function TodayView() {
  const today = todayStr();
  const exMap = useExercises();
  const data = useLive(async () => {
    const todays = await db.workouts.where('date').equals(today).toArray();
    const last = await lastWorkoutBefore(today);
    const protein = (await db.protein.where('date').equals(today).toArray()).reduce((n, p) => n + (Number(p.grams) || 0), 0);
    const proteinGoal = await getSetting('proteinGoal', DEFAULT_PROTEIN_GOAL);
    const workoutDays = await countWorkoutDays();
    return { todays: await loadWorkoutDetails(todays), last, protein, proteinGoal, workoutDays };
  }, [today]);
  const backup = useBackupStatus();

  if (!data) return html`<div class="page"></div>`;
  const { todays, last, protein, proteinGoal, workoutDays } = data;

  // 마지막 기록과 반대 종류를 제안 (기록이 없으면 근력)
  const suggest = last?.type === 'strength' ? 'cardio' : 'strength';
  const reason = !last
    ? '첫 기록을 시작해 볼까요?'
    : `${daysBetween(last.date, today) === 1 ? '어제' : fmtDate(last.date)} ${last.type === 'strength' ? '근력' : '유산소'} → 오늘은 ${suggest === 'strength' ? '근력' : '유산소'} 차례예요`;

  const doneToday = todays.some((w) => w.type === 'cardio' || w.entries.some((e) => e.sets.some((s) => s.done)));

  const strengthBtn = html`
    <button class=${'big-btn strength ' + (suggest === 'strength' ? 'primary' : 'secondary')} onClick=${() => startStrength()}>
      <span class="big-btn-icon">💪</span><span>근력 ${todays.some((w) => w.type === 'strength') ? '이어서' : '시작'}</span>
    </button>`;
  const cardioBtn = html`
    <button class=${'big-btn cardio ' + (suggest === 'cardio' ? 'primary' : 'secondary')} onClick=${() => startCardio()}>
      <span class="big-btn-icon">🏃</span><span>유산소 기록</span>
    </button>`;

  return html`
    <div class="page">
      <h1 class="page-title title-row">
        <span>${fmtDate(today)}</span>
        <span class="workout-count">${workoutDays}번 운동 완료</span>
      </h1>

      ${backup?.needReminder && html`
        <div class="banner warn" onClick=${() => setTab('settings')}>
          💾 ${backup.lastAt ? `마지막 백업 후 ${backup.days}일이 지났어요.` : '아직 백업한 적이 없어요.'} 눌러서 백업하기
        </div>`}

      <section class="card suggest">
        <div class="suggest-text">${doneToday ? '오늘도 수고했어요! 추가로 기록할 수 있어요.' : reason}</div>
        <div class="big-btn-row">
          ${suggest === 'strength' ? [strengthBtn, cardioBtn] : [cardioBtn, strengthBtn]}
          <button class="big-btn protein secondary" onClick=${() => startProtein()}>
            <span class="big-btn-icon">🥚</span><span>단백질기록</span>
            ${protein > 0 && html`<span class="muted small">${fmtNum(protein)} / ${proteinGoal}g</span>`}
          </button>
        </div>
      </section>

      <${WeeklyGoalCard} />

      <h2 class="section-title">오늘의 기록</h2>
      ${todays.length === 0 && html`<div class="empty">아직 기록이 없어요</div>`}
      ${todays.map((w) => html`<${WorkoutSummary} key=${w.id} w=${w} exMap=${exMap} onClick=${() => openWorkout(w)} />`)}

      <${DailyFold} date=${today} />
    </div>`;
}

let foldOpen = false;
/** 접히는 '컨디션·체중' 영역. 입력하지 않아도 운동 기록에는 영향 없음 */
export function DailyFold({ date }) {
  const [open, setOpenRaw] = useState(foldOpen);
  const setOpen = (v) => { foldOpen = v; setOpenRaw(v); };
  const summary = useLive(async () => {
    const b = await db.body.where('date').equals(date).first();
    const c = await db.conditions.where('date').equals(date).first();
    return [bodyText(b), conditionText(c)].filter(Boolean).join(' · ');
  }, [date], '');
  return html`
    <section class="card">
      <button class="fold-btn" onClick=${() => setOpen(!open)}>
        ${open ? '▾' : '▸'} 컨디션 · 체중 기록 <span class="muted small">(선택)</span>
      </button>
      ${!open && summary && html`<div class="muted small fold-sum">${summary}</div>`}
      ${open && html`<${DailyPanel} date=${date} />`}
    </section>`;
}
