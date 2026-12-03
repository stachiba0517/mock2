import { Project, Task } from './types/Project';

// 判定の基準日（モックなので固定）
export const BASE_DATE = new Date('2024-03-25');
// 予定進捗より何ポイント遅れたら「遅れ」とするか
export const DELAY_POINTS = 20;
// 期限まで何日以内を「期限が近い」とするか
export const SOON_DAYS = 7;
// 完成時見込みが予算を何%超えたら「予算超過」とするか
export const OVER_BUDGET_RATE = 0.05;

const DAY = 86400000;
export const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);

export const fmtDate = (date: Date) => date.toISOString().slice(0, 10);
export const shortDate = (date: Date) => fmtDate(date).slice(5).replace('-', '/');
export const yen = (n: number) => `${n < 0 ? '−' : ''}¥${Math.abs(Math.round(n)).toLocaleString()}`;
export const pct = (n: number) => `${Math.round(n)}%`;

// 予定進捗：開始日から終了日まで均等に進む前提
export const plannedProgress = (task: Task, at: Date = BASE_DATE) => {
  if (at <= task.startDate) return 0;
  if (at >= task.endDate) return 100;
  return (daysBetween(task.startDate, at) / daysBetween(task.startDate, task.endDate)) * 100;
};

export type TaskJudgement = '期限超過' | '遅れ' | '順調' | '完了';

export interface TaskState {
  task: Task;
  planned: number;       // 予定進捗（%）
  delayPoints: number;   // 予定 − 実績（ポイント）
  overdueDays: number;   // 期限超過日数（超過していなければ 0）
  daysToDue: number;     // 期限までの日数（過ぎていればマイナス）
  isSoon: boolean;       // 期限が近い（未完了で SOON_DAYS 日以内）
  judgement: TaskJudgement;
}

export const getTaskState = (task: Task): TaskState => {
  const planned = plannedProgress(task);
  const delayPoints = planned - task.progress;
  const daysToDue = daysBetween(BASE_DATE, task.endDate);
  const done = task.progress >= 100;

  let judgement: TaskJudgement = '順調';
  if (done) judgement = '完了';
  else if (daysToDue < 0) judgement = '期限超過';
  else if (delayPoints >= DELAY_POINTS) judgement = '遅れ';

  return {
    task,
    planned,
    delayPoints,
    overdueDays: !done && daysToDue < 0 ? -daysToDue : 0,
    daysToDue,
    isSoon: !done && daysToDue >= 0 && daysToDue <= SOON_DAYS,
    judgement
  };
};

export const isDelayed = (s: TaskState) => s.judgement === '期限超過' || s.judgement === '遅れ';

// EVM（出来高管理）
export interface ProjectEVM {
  project: Project;
  tasks: Task[];
  bac: number;   // 予算総額
  pv: number;    // 計画価値：予定進捗 × 予算
  ev: number;    // 出来高：実績進捗 × 予算
  ac: number;    // 実績コスト
  spi: number;   // EV / PV
  cpi: number;   // EV / AC
  eac: number;   // 完成時見込み：BAC / CPI
  variance: number;  // EAC − BAC（プラスなら超過見込み）
  progress: number;  // 実績進捗（予算で重み付け）
  planned: number;   // 予定進捗（予算で重み付け）
  delayedTasks: number;
  isOverBudget: boolean;
  isBehind: boolean;
  judgement: '完了' | '予算超過' | '遅れ' | '順調' | 'タスクなし';
}

const pvAt = (tasks: Task[], at: Date) => tasks.reduce((s, t) => s + t.budget * plannedProgress(t, at) / 100, 0);

export const getProjectEVM = (project: Project, allTasks: Task[]): ProjectEVM => {
  const tasks = allTasks.filter(t => t.projectId === project.id);
  const bac = tasks.reduce((s, t) => s + t.budget, 0);
  const pv = pvAt(tasks, BASE_DATE);
  const ev = tasks.reduce((s, t) => s + t.budget * t.progress / 100, 0);
  const ac = tasks.reduce((s, t) => s + t.actualCost, 0);
  const spi = pv > 0 ? ev / pv : 1;
  const cpi = ac > 0 ? ev / ac : 1;
  const eac = cpi > 0 ? bac / cpi : bac;
  const delayedTasks = tasks.map(getTaskState).filter(isDelayed).length;
  const done = project.status === 'completed' || (tasks.length > 0 && tasks.every(t => t.progress >= 100));
  const isOverBudget = !done && eac > bac * (1 + OVER_BUDGET_RATE);
  const isBehind = !done && delayedTasks > 0;

  return {
    project,
    tasks,
    bac,
    pv,
    ev,
    ac,
    spi,
    cpi,
    eac: done ? ac : eac,
    variance: (done ? ac : eac) - bac,
    progress: bac > 0 ? (ev / bac) * 100 : 0,
    planned: bac > 0 ? (pv / bac) * 100 : 0,
    delayedTasks,
    isOverBudget,
    isBehind,
    judgement: tasks.length === 0 ? 'タスクなし' : done ? '完了' : isOverBudget ? '予算超過' : isBehind ? '遅れ' : '順調'
  };
};

// グラフ用の推移。実績の履歴は持っていないので、EV・AC は計画（PV）の形に合わせて按分する
export interface EVMPoint { date: Date; pv: number; ev: number | null; ac: number | null }

export const getEVMSeries = (evm: ProjectEVM): EVMPoint[] => {
  const { project, tasks, pv, ev, ac } = evm;
  const points: EVMPoint[] = [];
  const total = daysBetween(project.startDate, project.endDate);
  const step = Math.max(1, Math.round(total / 30));
  for (let i = 0; i <= total; i += step) {
    const date = new Date(project.startDate.getTime() + i * DAY);
    const p = pvAt(tasks, date);
    const past = date <= BASE_DATE;
    points.push({
      date,
      pv: p,
      ev: past ? (pv > 0 ? ev * p / pv : 0) : null,
      ac: past ? (pv > 0 ? ac * p / pv : 0) : null
    });
  }
  // 基準日の点を必ず入れる
  if (BASE_DATE > project.startDate && BASE_DATE < project.endDate) {
    points.push({ date: BASE_DATE, pv, ev, ac });
    points.sort((a, b) => a.date.getTime() - b.date.getTime());
  }
  return points;
};
