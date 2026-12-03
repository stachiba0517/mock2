import React from 'react';
import { Project, Task } from './types/Project';
import { getProjectEVM } from './logic';

export type MenuId = 'home' | 'projects' | 'gantt' | 'evm' | 'reports';

export const menuItems: { id: MenuId; label: string }[] = [
  { id: 'home', label: 'ホーム' },
  { id: 'projects', label: '案件' },
  { id: 'gantt', label: 'ガントチャート' },
  { id: 'evm', label: 'EVM' },
  { id: 'reports', label: '集計' }
];

// 左のメニュー：画面の切り替えと、進行中の案件への近道
export default function Menu({ active, projectId, projects, tasks, onSelect, onOpenProject }: {
  active: MenuId;
  projectId?: string;
  projects: Project[];
  tasks: Task[];
  onSelect: (id: MenuId) => void;
  onOpenProject: (id: string) => void;
}) {
  const running = projects
    .filter(p => p.status !== 'completed')
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
    .map(p => getProjectEVM(p, tasks));
  const inMenu = running.some(e => e.project.id === projectId);

  return (
    <nav className="sidebar">
      <ul className="nav">
        {menuItems.map(item => (
          <li key={item.id}>
            <button className={active === item.id && !inMenu ? 'active' : ''} onClick={() => onSelect(item.id)}>
              {item.label}
            </button>
          </li>
        ))}
      </ul>

      <div className="nav-heading">進行中の案件</div>
      <ul className="nav nav-projects">
        {running.map(e => (
          <li key={e.project.id}>
            <button className={projectId === e.project.id ? 'active' : ''} onClick={() => onOpenProject(e.project.id)} title={e.project.name}>
              <i className={`dot ${e.isOverBudget || e.isBehind ? 'dot-red' : 'dot-green'}`} />
              <span>{e.project.name}</span>
            </button>
          </li>
        ))}
        {running.length === 0 && <li className="nav-empty">なし</li>}
      </ul>
    </nav>
  );
}
