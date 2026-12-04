import React, { useState } from 'react';
import Pill from '../Pill';
import { Project, Task } from '../types/Project';
import { BASE_DATE, SOON_DAYS, fmtDate, shortDate, yen, pct, getTaskState, getProjectEVM, isDelayed, TaskState } from '../logic';
import { go } from '../route';

const lateText = (s: TaskState) =>
  s.judgement === '期限超過' ? `${s.overdueDays}日超過` : `予定より${Math.round(s.delayPoints)}%`;

type CardId = 'delayed' | 'budget' | 'soon' | 'active';

export default function Home({ projects, tasks }: { projects: Project[]; tasks: Task[] }) {
  const [selected, setSelected] = useState<CardId>('delayed');
  const projectName = (id: string) => projects.find(p => p.id === id)?.name || '—';
  const openTask = (t: Task) => go(`/projects/${t.projectId}/tasks/${t.id}`);

  const evms = projects.map(p => getProjectEVM(p, tasks));
  const active = evms.filter(e => e.judgement !== '完了');
  const activeIds = new Set(active.map(e => e.project.id));
  const states = tasks.filter(t => activeIds.has(t.projectId)).map(getTaskState);

  const delayed = states.filter(isDelayed).sort((a, b) => b.overdueDays - a.overdueDays || b.delayPoints - a.delayPoints);
  const overdueCount = delayed.filter(s => s.judgement === '期限超過').length;

  const byVariance = [...active].filter(e => e.tasks.length > 0).sort((a, b) => b.variance - a.variance);
  const overBudget = byVariance.filter(e => e.isOverBudget);
  const overAmount = overBudget.reduce((s, e) => s + e.variance, 0);

  const soon = states.filter(s => s.isSoon).sort((a, b) => a.daysToDue - b.daysToDue);
  const doneCount = evms.length - active.length;

  const cards: { id: CardId; label: string; value: React.ReactNode; unit?: string; sub: string; alert: boolean; more: { label: string; path: string } }[] = [
    { id: 'delayed', label: '遅れているタスク', value: delayed.length, unit: '件', sub: `期限超過 ${overdueCount} / 予定より遅れ ${delayed.length - overdueCount}`, alert: delayed.length > 0, more: { label: 'ガントチャートで見る', path: '/gantt' } },
    { id: 'budget', label: '予算超過の見込み', value: yen(overAmount), sub: `${overBudget.length} 案件`, alert: overBudget.length > 0, more: { label: 'EVMで見る', path: '/evm' } },
    { id: 'soon', label: '期限が近いタスク', value: soon.length, unit: '件', sub: `${SOON_DAYS}日以内`, alert: false, more: { label: 'ガントチャートで見る', path: '/gantt' } },
    { id: 'active', label: '進行中の案件', value: active.length, unit: '件', sub: `完了 ${doneCount} 件`, alert: false, more: { label: '案件の一覧へ', path: '/projects' } }
  ];
  const current = cards.find(c => c.id === selected)!;

  const tables: { [key in CardId]: React.ReactNode } = {
    delayed: (
      <table className="table cards">
        <thead>
          <tr>
            <th>判定</th>
            <th>案件</th>
            <th>タスク</th>
            <th>担当</th>
            <th>期限</th>
            <th className="num">進捗</th>
            <th className="num">予定</th>
            <th className="num">遅れ</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {delayed.map(s => (
            <tr key={s.task.id}>
              <td data-label="判定"><Pill label={s.judgement} /></td>
              <td data-label="案件" className="wrap">{projectName(s.task.projectId)}</td>
              <td data-label="タスク" className="wrap strong">{s.task.name}</td>
              <td data-label="担当">{s.task.assignee || '—'}</td>
              <td data-label="期限">{shortDate(s.task.endDate)}</td>
              <td data-label="進捗" className="num">{s.task.progress}%</td>
              <td data-label="予定" className="num">{pct(s.planned)}</td>
              <td data-label="遅れ" className="num minus strong">{lateText(s)}</td>
              <td className="actions"><button className="link" onClick={() => openTask(s.task)}>進捗を更新</button></td>
            </tr>
          ))}
          {delayed.length === 0 && (
            <tr><td colSpan={9} className="empty">遅れているタスクはありません</td></tr>
          )}
        </tbody>
      </table>
    ),
    budget: (
      <table className="table cards">
        <thead>
          <tr>
            <th>判定</th>
            <th>案件</th>
            <th>顧客</th>
            <th className="num">予算</th>
            <th className="num">使った費用</th>
            <th className="num">進捗</th>
            <th className="num">完成時の見込み</th>
            <th className="num">予算との差</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {byVariance.map(e => (
            <tr key={e.project.id}>
              <td data-label="判定"><Pill label={e.isOverBudget ? '予算超過' : e.judgement} /></td>
              <td data-label="案件" className="wrap strong">{e.project.name}</td>
              <td data-label="顧客" className="wrap">{e.project.client || '—'}</td>
              <td data-label="予算" className="num">{yen(e.bac)}</td>
              <td data-label="使った費用" className="num">{yen(e.ac)}</td>
              <td data-label="進捗" className="num">{pct(e.progress)}</td>
              <td data-label="完成時の見込み" className="num">{yen(e.eac)}</td>
              <td data-label="予算との差" className={`num ${e.variance > 0 ? 'minus strong' : ''}`}>{e.variance > 0 ? '+' : ''}{yen(e.variance)}</td>
              <td className="actions"><button className="link" onClick={() => go(`/projects/${e.project.id}`)}>開く</button></td>
            </tr>
          ))}
          {byVariance.length === 0 && (
            <tr><td colSpan={9} className="empty">進行中の案件はありません</td></tr>
          )}
        </tbody>
      </table>
    ),
    soon: (
      <table className="table cards">
        <thead>
          <tr>
            <th>期限</th>
            <th className="num">残り</th>
            <th>案件</th>
            <th>タスク</th>
            <th>担当</th>
            <th className="num">進捗</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {soon.map(s => (
            <tr key={s.task.id}>
              <td data-label="期限">{shortDate(s.task.endDate)}</td>
              <td data-label="残り" className="num">{s.daysToDue === 0 ? '今日' : `${s.daysToDue}日`}</td>
              <td data-label="案件" className="wrap">{projectName(s.task.projectId)}</td>
              <td data-label="タスク" className="wrap strong">{s.task.name}</td>
              <td data-label="担当">{s.task.assignee || '—'}</td>
              <td data-label="進捗" className="num">{s.task.progress}%</td>
              <td className="actions"><button className="link" onClick={() => openTask(s.task)}>進捗を更新</button></td>
            </tr>
          ))}
          {soon.length === 0 && (
            <tr><td colSpan={7} className="empty">期限が近いタスクはありません</td></tr>
          )}
        </tbody>
      </table>
    ),
    active: (
      <table className="table cards">
        <thead>
          <tr>
            <th>案件</th>
            <th>顧客</th>
            <th>期間</th>
            <th>進捗</th>
            <th className="num">予定</th>
            <th className="num">遅れタスク</th>
            <th>判定</th>
          </tr>
        </thead>
        <tbody>
          {active.map(e => (
            <tr key={e.project.id}>
              <td data-label="案件" className="wrap strong"><button className="link plain" onClick={() => go(`/projects/${e.project.id}`)}>{e.project.name}</button></td>
              <td data-label="顧客" className="wrap">{e.project.client || '—'}</td>
              <td data-label="期間">{shortDate(e.project.startDate)}〜{shortDate(e.project.endDate)}</td>
              <td data-label="進捗">
                <span className={`meter ${e.isBehind ? 'late' : ''}`}><span style={{ width: pct(e.progress) }} /></span>
                {pct(e.progress)}
              </td>
              <td data-label="予定" className="num">{pct(e.planned)}</td>
              <td data-label="遅れタスク" className={`num ${e.delayedTasks > 0 ? 'minus strong' : ''}`}>{e.delayedTasks > 0 ? `${e.delayedTasks}件` : '—'}</td>
              <td data-label="判定"><Pill label={e.judgement} /></td>
            </tr>
          ))}
          {active.length === 0 && (
            <tr><td colSpan={7} className="empty">進行中の案件はありません</td></tr>
          )}
        </tbody>
      </table>
    )
  };

  return (
    <div className="page">
      <div className="page-head">
        <h2>ホーム</h2>
        <span className="note">基準日 {fmtDate(BASE_DATE)}</span>
      </div>

      <div className="stat-cards">
        {cards.map(c => (
          <button
            key={c.id}
            className={`stat-card ${c.alert ? 'alert' : ''} ${selected === c.id ? 'selected' : ''}`}
            onClick={() => setSelected(c.id)}
          >
            <span className="stat-label">{c.label}</span>
            <span className="stat-value">{c.value}{c.unit && <small>{c.unit}</small>}</span>
            <span className="stat-sub">{c.sub}</span>
          </button>
        ))}
      </div>

      <section className="stat-panel">
        <div className="stat-panel-head">
          <h3>{current.label}</h3>
          <button className="link" onClick={() => go(current.more.path)}>{current.more.label}</button>
        </div>
        <div className="stat-panel-body">{tables[selected]}</div>
      </section>
    </div>
  );
}
