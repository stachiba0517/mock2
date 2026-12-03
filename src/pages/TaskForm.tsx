import React, { useState } from 'react';
import { Task } from '../types/Project';
import { statusOf } from '../data/templateData';
import { fmtDate } from '../logic';

export default function TaskForm({ task, siblings, onSave, onClose }: {
  task: Task;            // 新規のときは空のタスク
  siblings: Task[];      // 同じ案件のほかのタスク（前のタスクの候補）
  onSave: (task: Task) => void;
  onClose: () => void;
}) {
  const isNew = !task.name;
  const [form, setForm] = useState({
    name: task.name,
    assignee: task.assignee || '',
    startDate: fmtDate(task.startDate),
    endDate: fmtDate(task.endDate),
    progress: String(task.progress),
    budget: String(task.budget || ''),
    actualCost: String(task.actualCost || ''),
    description: task.description,
    dependencies: task.dependencies || []
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  const toggleDep = (id: string) =>
    setForm(prev => ({
      ...prev,
      dependencies: prev.dependencies.includes(id) ? prev.dependencies.filter(d => d !== id) : [...prev.dependencies, id]
    }));

  const submit = () => {
    const progress = Number(form.progress);
    const next: { [key: string]: string } = {};
    if (!form.name.trim()) next.name = '入力してください';
    if (!form.startDate) next.startDate = '入力してください';
    if (!form.endDate) next.endDate = '入力してください';
    if (form.startDate && form.endDate && form.startDate > form.endDate) next.endDate = '開始日より後にしてください';
    if (!(progress >= 0 && progress <= 100)) next.progress = '0〜100 で入力してください';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({
      ...task,
      name: form.name.trim(),
      assignee: form.assignee.trim(),
      startDate: new Date(form.startDate),
      endDate: new Date(form.endDate),
      progress: Math.round(progress),
      status: statusOf(progress),
      budget: Number(form.budget) || 0,
      actualCost: Number(form.actualCost) || 0,
      description: form.description.trim(),
      dependencies: form.dependencies,
      updatedAt: new Date()
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>{isNew ? 'タスクの追加' : 'タスクの編集'}</h3>
        <div className="form">
          <div className="form-grid">
            <label>タスク名 *
              <input type="text" value={form.name} onChange={set('name')} autoFocus={isNew} />
              {errors.name && <span className="error-text">{errors.name}</span>}
            </label>
            <label>担当
              <input type="text" value={form.assignee} onChange={set('assignee')} />
            </label>
            <label>開始日 *
              <input type="date" value={form.startDate} onChange={set('startDate')} />
              {errors.startDate && <span className="error-text">{errors.startDate}</span>}
            </label>
            <label>終了日 *
              <input type="date" value={form.endDate} onChange={set('endDate')} />
              {errors.endDate && <span className="error-text">{errors.endDate}</span>}
            </label>
            <label>進捗（%）
              <input type="number" min="0" max="100" step="5" value={form.progress} onChange={set('progress')} autoFocus={!isNew} />
              {errors.progress && <span className="error-text">{errors.progress}</span>}
            </label>
            <span />
            <label>予算（円）
              <input type="number" min="0" step="10000" value={form.budget} onChange={set('budget')} />
            </label>
            <label>使った費用（円）
              <input type="number" min="0" step="10000" value={form.actualCost} onChange={set('actualCost')} />
            </label>
          </div>
          {siblings.length > 0 && (
            <fieldset className="checks">
              <legend>前のタスク（終わってから始める）</legend>
              {siblings.map(t => (
                <label key={t.id}>
                  <input type="checkbox" checked={form.dependencies.includes(t.id)} onChange={() => toggleDep(t.id)} />
                  {t.name}
                </label>
              ))}
            </fieldset>
          )}
          <label>内容
            <textarea rows={2} value={form.description} onChange={set('description')} />
          </label>
          <div className="form-actions">
            <button onClick={onClose}>キャンセル</button>
            <button className="primary" onClick={submit}>{isNew ? '追加' : '更新'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
