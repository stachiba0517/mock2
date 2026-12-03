import React from 'react';

// ホームの1行：左に大きな数字、右にその中身
export default function KpiRow({ tone, label, value, unit, sub, onClick, children }: {
  tone: 'red' | 'green' | 'gray';
  label: string;
  value: React.ReactNode;
  unit?: string;
  sub?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className={`kpi-row kpi-${tone}`}>
      <button className="kpi-card" onClick={onClick}>
        <span className="kpi-label">{label}</span>
        <span className="kpi-value">{value}{unit && <small>{unit}</small>}</span>
        {sub && <span className="kpi-sub">{sub}</span>}
      </button>
      <div className="kpi-body">{children}</div>
    </section>
  );
}
