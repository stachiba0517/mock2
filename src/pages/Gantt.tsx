import React, { useState } from 'react';
import { Project, Task } from '../types/Project';
import { BASE_DATE, fmtDate, shortDate, getTaskState, getProjectEVM } from '../logic';
import { go } from '../route';

const DAY = 86400000;

export default function Gantt({ projects, tasks }: { projects: Project[]; tasks: Task[] }) {
  const [projectId, setProjectId] = useState('active');

  const shown = projects
    .filter(p => projectId === 'all' || (projectId === 'active' ? p.status !== 'completed' : p.id === projectId))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

  const shownTasks = tasks.filter(t => shown.some(p => p.id === t.projectId));
  const dates = [...shown.flatMap(p => [p.startDate, p.endDate]), ...shownTasks.flatMap(t => [t.startDate, t.endDate])];
  const min = dates.length ? Math.min(...dates.map(d => d.getTime())) : BASE_DATE.getTime();
  const max = dates.length ? Math.max(...dates.map(d => d.getTime())) + DAY : BASE_DATE.getTime() + DAY;
  // 月の境目から表示する
  const startD = new Date(min);
  const from = Date.UTC(startD.getUTCFullYear(), startD.getUTCMonth(), 1);
  const endD = new Date(max);
  const to = Date.UTC(endD.getUTCFullYear(), endD.getUTCMonth() + 1, 1);
  const span = to - from;
  const x = (t: number) => `${((t - from) / span) * 100}%`;
  const w = (a: Date, b: Date) => `${((b.getTime() + DAY - a.getTime()) / span) * 100}%`;

  const months: { label: string; left: string; width: string }[] = [];
  for (let m = new Date(from); m.getTime() < to; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1))) {
    const next = Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1);
    const label = m.getUTCMonth() === 0 || months.length === 0 ? `${m.getUTCFullYear()}年${m.getUTCMonth() + 1}月` : `${m.getUTCMonth() + 1}月`;
    months.push({ label, left: x(m.getTime()), width: `${((next - m.getTime()) / span) * 100}%` });
  }
  const showBase = BASE_DATE.getTime() >= from && BASE_DATE.getTime() <= to;

  const grid = (
    <div className="gantt-grid">
      {months.map(m => <div key={m.left} className="gantt-month-line" style={{ left: m.left }} />)}
      {showBase && <div className="gantt-base" style={{ left: x(BASE_DATE.getTime()) }} />}
    </div>
  );

  return (
    <div className="page">
      <div className="page-head">
        <h2>ガントチャート</h2>
        <div className="toolbar">
          <select value={projectId} onChange={e => setProjectId(e.target.value)}>
            <option value="active">進行中の案件</option>
            <option value="all">すべての案件</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className="legend">
            <i className="bar-normal" />順調
            <i className="bar-late" />遅れ
            <i className="bar-done" />完了
            <i className="line-base" />基準日 {shortDate(BASE_DATE)}
          </span>
        </div>
      </div>

      <div className="gantt-scroll">
      <div className="gantt">
        <div className="gantt-row gantt-head">
          <div className="gantt-label">タスク</div>
          <div className="gantt-track">
            {months.map(m => (
              <div key={m.left} className="gantt-month" style={{ left: m.left, width: m.width }}>{m.label}</div>
            ))}
          </div>
        </div>

        {shown.map(p => {
          const evm = getProjectEVM(p, tasks);
          const rows = evm.tasks.slice().sort((a, b) => a.startDate.getTime() - b.startDate.getTime()).map(getTaskState);
          return (
            <React.Fragment key={p.id}>
              <div className="gantt-row gantt-project">
                <div className="gantt-label">
                  <button className="link plain strong" onClick={() => go(`/projects/${p.id}`)}>{p.name}</button>
                </div>
                <div className="gantt-track">
                  {grid}
                  <div className="gantt-bar project" style={{ left: x(p.startDate.getTime()), width: w(p.startDate, p.endDate) }}>
                    <span style={{ width: `${Math.round(evm.progress)}%` }} />
                  </div>
                </div>
              </div>
              {rows.map(s => {
                const tone = s.judgement === '完了' ? 'done' : s.judgement === '順調' ? 'normal' : 'late';
                return (
                  <div key={s.task.id} className="gantt-row">
                    <div className="gantt-label">
                      <button className="link plain" onClick={() => go(`/projects/${p.id}/tasks/${s.task.id}`)}>{s.task.name}</button>
                      <span className="gantt-sub">{s.task.assignee}</span>
                    </div>
                    <div className="gantt-track">
                      {grid}
                      <button
                        className={`gantt-bar ${tone}`}
                        style={{ left: x(s.task.startDate.getTime()), width: w(s.task.startDate, s.task.endDate) }}
                        title={`${s.task.name}  ${fmtDate(s.task.startDate)}〜${fmtDate(s.task.endDate)}  ${s.task.progress}%`}
                        onClick={() => go(`/projects/${p.id}/tasks/${s.task.id}`)}
                      >
                        <span style={{ width: `${s.task.progress}%` }} />
                      </button>
                      <span className="gantt-pct" style={{ left: `calc(${x(s.task.endDate.getTime() + DAY)} + 4px)` }}>{s.task.progress}%</span>
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          );
        })}
        {shown.length === 0 && <p className="empty-box">表示する案件はありません</p>}
      </div>
      </div>
    </div>
  );
}
