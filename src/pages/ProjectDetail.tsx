import React from 'react';
import Pill from '../Pill';
import TaskForm from './TaskForm';
import { Project, Task, projectStatusLabel } from '../types/Project';
import { BASE_DATE, fmtDate, shortDate, yen, pct, getProjectEVM, getTaskState } from '../logic';
import { go, replace } from '../route';

export default function ProjectDetail({ project, tasks, openTaskId, onDeleteProject, onSaveTask, onDeleteTask, newTaskId }: {
  project: Project;
  tasks: Task[];
  openTaskId?: string;
  onDeleteProject: () => void;
  onSaveTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  newTaskId: () => string;
}) {
  const evm = getProjectEVM(project, tasks);
  const rows = [...evm.tasks].sort((a, b) => a.startDate.getTime() - b.startDate.getTime()).map(getTaskState);
  const nameOf = (id: string) => tasks.find(t => t.id === id)?.name || '';
  const base = `/projects/${project.id}`;

  // 開いているタスク（new は新規）
  let editing: Task | undefined;
  if (openTaskId === 'new') {
    editing = {
      id: '',
      projectId: project.id,
      name: '',
      description: '',
      startDate: BASE_DATE > project.startDate ? BASE_DATE : project.startDate,
      endDate: project.endDate,
      status: 'not-started',
      progress: 0,
      budget: 0,
      actualCost: 0,
      dependencies: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
  } else if (openTaskId) {
    editing = evm.tasks.find(t => t.id === openTaskId);
  }

  return (
    <div className="page">
      <button className="link back" onClick={() => go('/projects')}>案件一覧</button>
      <div className="page-head">
        <h2>{project.name}</h2>
        <div className="toolbar">
          <button onClick={() => go(`${base}/edit`)}>編集</button>
          <button className="danger" onClick={onDeleteProject}>削除</button>
        </div>
      </div>

      <dl className="facts">
        <div><dt>判定</dt><dd><Pill label={evm.judgement} /></dd></div>
        <div><dt>顧客</dt><dd>{project.client || '—'}</dd></div>
        <div><dt>期間</dt><dd>{fmtDate(project.startDate)} 〜 {fmtDate(project.endDate)}</dd></div>
        <div><dt>状態</dt><dd>{projectStatusLabel[project.status]}</dd></div>
        <div><dt>進捗（予定）</dt><dd>{pct(evm.progress)}（{pct(evm.planned)}）</dd></div>
        <div><dt>予算</dt><dd>{yen(evm.bac)}</dd></div>
        <div><dt>使った費用</dt><dd>{yen(evm.ac)}</dd></div>
        <div><dt>完成時の見込み</dt><dd className={evm.isOverBudget ? 'minus' : ''}>{yen(evm.eac)}</dd></div>
      </dl>
      {project.description && <p className="description">{project.description}</p>}

      <div className="section-head">
        <h3>タスク（{rows.length}件）</h3>
        <button className="primary" onClick={() => go(`${base}/tasks/new`)}>タスクを追加</button>
      </div>
      <div className="table-scroll">
        <table className="table cards">
          <thead>
            <tr>
              <th>判定</th>
              <th>タスク</th>
              <th>担当</th>
              <th>開始</th>
              <th>終了</th>
              <th>進捗</th>
              <th className="num">予定</th>
              <th className="num">予算</th>
              <th className="num">使った費用</th>
              <th>前のタスク</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.task.id}>
                <td data-label="判定"><Pill label={s.judgement} /></td>
                <td data-label="タスク" className="wrap strong">{s.task.name}</td>
                <td data-label="担当">{s.task.assignee || '—'}</td>
                <td data-label="開始">{shortDate(s.task.startDate)}</td>
                <td data-label="終了" className={s.judgement === '期限超過' ? 'minus' : ''}>{shortDate(s.task.endDate)}</td>
                <td data-label="進捗">
                  <span className={`meter ${s.judgement === '期限超過' || s.judgement === '遅れ' ? 'late' : ''}`}><span style={{ width: `${s.task.progress}%` }} /></span>
                  {s.task.progress}%
                </td>
                <td data-label="予定" className="num">{pct(s.planned)}</td>
                <td data-label="予算" className="num">{yen(s.task.budget)}</td>
                <td data-label="使った費用" className={`num ${s.task.actualCost > s.task.budget ? 'minus' : ''}`}>{yen(s.task.actualCost)}</td>
                <td data-label="前のタスク" className="free">{(s.task.dependencies || []).map(nameOf).filter(Boolean).join('、') || '—'}</td>
                <td className="actions">
                  <button className="link" onClick={() => go(`${base}/tasks/${s.task.id}`)}>編集</button>
                  <button className="link danger" onClick={() => onDeleteTask(s.task.id)}>削除</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={11} className="empty">タスクはまだありません</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <TaskForm
          key={editing.id || 'new'}
          task={editing}
          siblings={evm.tasks.filter(t => t.id !== editing?.id)}
          onSave={t => onSaveTask(t.id ? t : { ...t, id: newTaskId() })}
          onClose={() => replace(base)}
        />
      )}
    </div>
  );
}
