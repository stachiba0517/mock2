import React from 'react';

export type MenuId = 'home' | 'projects' | 'gantt' | 'evm' | 'reports';

export const menuItems: { id: MenuId; label: string }[] = [
  { id: 'home', label: 'ホーム' },
  { id: 'projects', label: '案件' },
  { id: 'gantt', label: 'ガントチャート' },
  { id: 'evm', label: 'EVM' },
  { id: 'reports', label: '集計' }
];

// ヘッダーのタブ
export default function Menu({ active, onSelect }: { active: MenuId; onSelect: (id: MenuId) => void }) {
  return (
    <nav>
      <ul className="tabs">
        {menuItems.map(item => (
          <li key={item.id}>
            <button className={active === item.id ? 'active' : ''} onClick={() => onSelect(item.id)}>
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
