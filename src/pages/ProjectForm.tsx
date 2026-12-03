import React, { useState } from 'react';
import { Project, ProjectStatus, projectStatusLabel } from '../types/Project';
import { fmtDate } from '../logic';
import { go } from '../route';

type Input = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>;

export default function ProjectForm({ project, onSave }: { project?: Project; onSave: (input: Input) => void }) {
  const [form, setForm] = useState({
    name: project?.name || '',
    client: project?.client || '',
    description: project?.description || '',
    startDate: project ? fmtDate(project.startDate) : '',
    endDate: project ? fmtDate(project.endDate) : '',
    status: project?.status || ('planning' as ProjectStatus)
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  const submit = () => {
    const next: { [key: string]: string } = {};
    if (!form.name.trim()) next.name = '入力してください';
    if (!form.startDate) next.startDate = '入力してください';
    if (!form.endDate) next.endDate = '入力してください';
    if (form.startDate && form.endDate && form.startDate > form.endDate) next.endDate = '開始日より後にしてください';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({
      name: form.name.trim(),
      client: form.client.trim(),
      description: form.description.trim(),
      startDate: new Date(form.startDate),
      endDate: new Date(form.endDate),
      status: form.status
    });
  };

  return (
    <div className="page">
      <h2>{project ? '案件の編集' : '案件の登録'}</h2>
      <div className="form">
        <div className="form-grid">
          <label>案件名 *
            <input type="text" value={form.name} onChange={set('name')} />
            {errors.name && <span className="error-text">{errors.name}</span>}
          </label>
          <label>顧客
            <input type="text" value={form.client} onChange={set('client')} />
          </label>
          <label>開始日 *
            <input type="date" value={form.startDate} onChange={set('startDate')} />
            {errors.startDate && <span className="error-text">{errors.startDate}</span>}
          </label>
          <label>終了日 *
            <input type="date" value={form.endDate} onChange={set('endDate')} />
            {errors.endDate && <span className="error-text">{errors.endDate}</span>}
          </label>
          <label>状態
            <select value={form.status} onChange={set('status')}>
              {(Object.keys(projectStatusLabel) as ProjectStatus[]).map(s => (
                <option key={s} value={s}>{projectStatusLabel[s]}</option>
              ))}
            </select>
          </label>
        </div>
        <label>内容
          <textarea rows={3} value={form.description} onChange={set('description')} />
        </label>
        <div className="form-actions">
          <button onClick={() => go(project ? `/projects/${project.id}` : '/projects')}>キャンセル</button>
          <button className="primary" onClick={submit}>{project ? '更新' : '登録'}</button>
        </div>
      </div>
    </div>
  );
}
