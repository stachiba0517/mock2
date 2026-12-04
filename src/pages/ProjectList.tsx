import React, { useState } from 'react';
import Pill from '../Pill';
import { Project, ProjectStatus, Task, projectStatusLabel } from '../types/Project';
import { fmtDate, shortDate, yen, pct, getProjectEVM } from '../logic';
import { go } from '../route';

const period = (a: Date, b: Date) =>
  `${fmtDate(a).replace(/-/g, '/')}〜${a.getUTCFullYear() === b.getUTCFullYear() ? shortDate(b) : fmtDate(b).replace(/-/g, '/')}`;

type Filter = 'all' | ProjectStatus;

export default function ProjectList({ projects, tasks, onDelete }: {
  projects: Project[];
  tasks: Task[];
  onDelete: (id: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [term, setTerm] = useState('');

  const q = term.toLowerCase();
  const rows = projects
    .filter(p => (filter === 'all' || p.status === filter) &&
      (p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q)))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
    .map(p => getProjectEVM(p, tasks));

  const filters: Filter[] = ['all', 'planning', 'in-progress', 'on-hold', 'completed'];

  return (
    <div className="page">
      <div className="page-head">
        <h2>案件一覧</h2>
        <button className="primary" onClick={() => go('/projects/new')}>案件を登録</button>
      </div>

      <div className="toolbar filter-bar">
        <input type="search" placeholder="案件名・顧客で検索" value={term} onChange={e => setTerm(e.target.value)} />
        <div className="segmented">
          {filters.map(f => (
            <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
              {f === 'all' ? 'すべて' : projectStatusLabel[f]}
            </button>
          ))}
        </div>
      </div>

      <div className="table-scroll">
        <table className="table cards">
          <thead>
            <tr>
              <th>判定</th>
              <th>案件名</th>
              <th>顧客</th>
              <th>期間</th>
              <th>進捗</th>
              <th className="num">予算</th>
              <th className="num">完成時の見込み</th>
              <th className="num">遅れ</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(e => (
              <tr key={e.project.id}>
                <td data-label="判定"><Pill label={e.judgement} /></td>
                <td data-label="案件名" className="wrap strong"><button className="link plain" onClick={() => go(`/projects/${e.project.id}`)}>{e.project.name}</button></td>
                <td data-label="顧客" className="wrap">{e.project.client || '—'}</td>
                <td data-label="期間">{period(e.project.startDate, e.project.endDate)}</td>
                <td data-label="進捗">
                  <span className={`meter ${e.isBehind ? 'late' : ''}`}><span style={{ width: pct(e.progress) }} /></span>
                  {pct(e.progress)}
                </td>
                <td data-label="予算" className="num">{yen(e.bac)}</td>
                <td data-label="完成時の見込み" className={`num ${e.isOverBudget ? 'minus strong' : ''}`}>{yen(e.eac)}</td>
                <td data-label="遅れ" className={`num ${e.delayedTasks > 0 ? 'minus' : ''}`}>{e.delayedTasks > 0 ? `${e.delayedTasks}件` : '—'}</td>
                <td className="actions">
                  <button className="link danger" onClick={() => onDelete(e.project.id)}>削除</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={9} className="empty">該当する案件はありません</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
