// 단백질 기록 화면: 일일 목표 + 1회, 2회… 섭취량 기록
import { html } from '../vendor/preact-htm.mjs';
import {
  db, useLive, getSetting, setSetting, addProtein, updateProtein, deleteProtein, DEFAULT_PROTEIN_GOAL,
} from '../db.js';
import { Stepper, TopBar } from '../components.js';
import { fmtDate, fmtNum, todayStr, vibrate } from '../util.js';

export function ProteinView({ date = todayStr() }) {
  const goal = useLive(() => getSetting('proteinGoal', DEFAULT_PROTEIN_GOAL), [], null);
  const list = useLive(
    async () => (await db.protein.where('date').equals(date).toArray()).sort((a, b) => a.order - b.order),
    [date],
  );

  if (goal == null || !list) return html`<div class="page"></div>`;

  const total = list.reduce((n, p) => n + (Number(p.grams) || 0), 0);
  const pct = goal ? Math.min(100, Math.round((total / goal) * 100)) : 0;
  const left = Math.max(0, goal - total);

  const add = async () => {
    vibrate();
    // 직전 기록과 같은 양으로 추가 (오늘 첫 기록이면 마지막으로 먹은 양, 없으면 25g)
    let grams = list[list.length - 1]?.grams;
    if (grams == null) grams = (await db.protein.orderBy('date').last())?.grams ?? 25;
    await addProtein(date, grams);
  };

  return html`
    <div class="page has-topbar">
      <${TopBar} title="단백질 기록" sub=${date === todayStr() ? '오늘' : fmtDate(date)} />

      <section class="card">
        <div class="field-label">일일 목표 섭취량</div>
        <${Stepper} label="일일 목표 (g)" value=${goal} step=${5} min=${0} decimal=${false}
          display=${(v) => `${v}g`} onChange=${(v) => setSetting('proteinGoal', Math.round(v))} />
      </section>

      <section class="card">
        <div class="goal-head">
          <span class="protein-total">${fmtNum(total)}g</span>
          <span class="muted">/ ${goal}g · ${pct}% ${pct >= 100 ? '🎉' : ''}</span>
        </div>
        <div class="goal-bar"><div class="goal-fill protein" style=${`width:${pct}%`}></div></div>
        <div class="hint">${left > 0 ? `목표까지 ${fmtNum(left)}g 남았어요` : '오늘 목표를 채웠어요!'}</div>
      </section>

      <section class="card">
        ${list.length === 0 && html`<div class="empty">아직 기록이 없어요</div>`}
        ${list.map((p, i) => html`
          <div class="protein-row" key=${p.id}>
            <span class="protein-no">${i + 1}회</span>
            <${Stepper} label=${`${i + 1}회 섭취량 (g)`} value=${p.grams} step=${5} min=${0}
              display=${(v) => `${fmtNum(v)}g`} onChange=${(v) => updateProtein(p.id, { grams: v })} />
            <button class="icon-btn" aria-label=${`${i + 1}회 삭제`} onClick=${() => deleteProtein(p.id)}>🗑</button>
          </div>`)}
        <button class="btn full" style="margin-top:8px" onClick=${add}>+ ${list.length + 1}회 추가</button>
      </section>
    </div>`;
}
