import React from 'react';

export type MenuId = 'home' | 'projects' | 'gantt' | 'evm' | 'reports';

export const menuItems: { id: MenuId; label: string }[] = [
  { id: 'home', label: 'ホーム' },
  { id: 'projects', label: '案件一覧' },
  { id: 'gantt', label: 'ガントチャート' },
  { id: 'evm', label: 'EVM' },
  { id: 'reports', label: '集計' }
];

export default function Menu({ active, onSelect, onReset }: {
  active: MenuId;
  onSelect: (id: MenuId) => void;
  onReset: () => void;
}) {
  return (
    <nav className="sidebar">
      <ul>
        {menuItems.map(item => (
          <li key={item.id}>
            <button className={active === item.id ? 'active' : ''} onClick={() => onSelect(item.id)}>
              {item.label}
            </button>
          </li>
        ))}
      </ul>
      <div className="sidebar-foot">
        <button onClick={onReset}>初期データに戻す</button>
      </div>
    </nav>
  );
}
