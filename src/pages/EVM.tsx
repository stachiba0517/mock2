import React, { useState } from 'react';
import Pill from '../Pill';
import { Project, Task } from '../types/Project';
import { BASE_DATE, shortDate, yen, getProjectEVM, getEVMSeries, ProjectEVM } from '../logic';

const ratio = (n: number) => n.toFixed(2);

export default function EVM({ projects, tasks }: { projects: Project[]; tasks: Task[] }) {
  const evms = projects.map(p => getProjectEVM(p, tasks)).filter(e => e.tasks.length > 0);
  const [selectedId, setSelectedId] = useState(() => (evms.find(e => e.judgement !== '完了') || evms[0])?.project.id);
  const selected = evms.find(e => e.project.id === selectedId);

  const total = evms.filter(e => e.judgement !== '完了').reduce(
    (s, e) => ({ bac: s.bac + e.bac, pv: s.pv + e.pv, ev: s.ev + e.ev, ac: s.ac + e.ac, eac: s.eac + e.eac }),
    { bac: 0, pv: 0, ev: 0, ac: 0, eac: 0 }
  );

  return (
    <div className="page">
      <div className="page-head">
        <h2>EVM</h2>
        <span className="note">基準日 {BASE_DATE.toISOString().slice(0, 10)}</span>
      </div>

      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>判定</th>
              <th>案件</th>
              <th className="num">予算</th>
              <th className="num">計画</th>
              <th className="num">出来高</th>
              <th className="num">使った費用</th>
              <th className="num">SPI</th>
              <th className="num">CPI</th>
              <th className="num">完成時の見込み</th>
              <th className="num">予算との差</th>
            </tr>
          </thead>
          <tbody>
            {evms.map(e => (
              <tr key={e.project.id} className={e.project.id === selectedId ? 'selected' : ''}>
                <td><Pill label={e.judgement} /></td>
                <td className="wrap strong"><button className="link plain" onClick={() => setSelectedId(e.project.id)}>{e.project.name}</button></td>
                <td className="num">{yen(e.bac)}</td>
                <td className="num">{yen(e.pv)}</td>
                <td className="num">{yen(e.ev)}</td>
                <td className="num">{yen(e.ac)}</td>
                <td className={`num ${e.spi < 0.9 && e.judgement !== '完了' ? 'minus' : ''}`}>{ratio(e.spi)}</td>
                <td className={`num ${e.cpi < 0.95 && e.judgement !== '完了' ? 'minus' : ''}`}>{ratio(e.cpi)}</td>
                <td className="num">{yen(e.eac)}</td>
                <td className={`num ${e.variance > 0 ? 'minus strong' : ''}`}>{e.variance > 0 ? '+' : ''}{yen(e.variance)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td></td>
              <td>進行中の合計</td>
              <td className="num">{yen(total.bac)}</td>
              <td className="num">{yen(total.pv)}</td>
              <td className="num">{yen(total.ev)}</td>
              <td className="num">{yen(total.ac)}</td>
              <td className="num">{total.pv > 0 ? ratio(total.ev / total.pv) : '—'}</td>
              <td className="num">{total.ac > 0 ? ratio(total.ev / total.ac) : '—'}</td>
              <td className="num">{yen(total.eac)}</td>
              <td className="num">{total.eac - total.bac > 0 ? '+' : ''}{yen(total.eac - total.bac)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {selected && <EVMChart evm={selected} />}
    </div>
  );
}

const W = 900;
const H = 300;
const PAD = { left: 64, right: 16, top: 16, bottom: 28 };

function EVMChart({ evm }: { evm: ProjectEVM }) {
  const points = getEVMSeries(evm);
  if (points.length < 2) return null;

  const t0 = points[0].date.getTime();
  const t1 = points[points.length - 1].date.getTime();
  const maxY = Math.max(evm.bac, evm.eac, ...points.map(p => Math.max(p.pv, p.ac || 0))) * 1.05;
  const sx = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * (W - PAD.left - PAD.right);
  const sy = (v: number) => H - PAD.bottom - (v / maxY) * (H - PAD.top - PAD.bottom);
  const path = (key: 'pv' | 'ev' | 'ac') =>
    points.filter(p => p[key] !== null).map((p, i) => `${i ? 'L' : 'M'}${sx(p.date.getTime()).toFixed(1)},${sy(p[key] as number).toFixed(1)}`).join(' ');

  // 目盛り：100万円単位を基本に 4〜6 本
  const unit = maxY > 8000000 ? 2000000 : maxY > 4000000 ? 1000000 : 500000;
  const ticks: number[] = [];
  for (let v = 0; v <= maxY; v += unit) ticks.push(v);

  const months: Date[] = [];
  const s = new Date(t0);
  for (let m = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + 1, 1)); m.getTime() <= t1; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1))) {
    months.push(m);
  }
  const base = BASE_DATE.getTime();
  const showBase = base > t0 && base < t1;

  return (
    <section className="chart-box">
      <div className="section-head">
        <h3>{evm.project.name}</h3>
        <span className="legend">
          <i className="c-pv" />計画（PV）
          <i className="c-ev" />出来高（EV）
          <i className="c-ac" />使った費用（AC）
          <i className="c-bac" />予算（BAC）
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="evm-chart" role="img" aria-label={`${evm.project.name} のEVMグラフ`}>
        {ticks.map(v => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={sy(v)} y2={sy(v)} className="grid" />
            <text x={PAD.left - 6} y={sy(v) + 4} textAnchor="end">{v === 0 ? '0' : `${v / 10000}万`}</text>
          </g>
        ))}
        {months.map(m => (
          <text key={m.getTime()} x={sx(m.getTime())} y={H - 8} textAnchor="middle">{m.getUTCMonth() + 1}月</text>
        ))}
        <line x1={PAD.left} x2={W - PAD.right} y1={sy(evm.bac)} y2={sy(evm.bac)} className="bac" />
        {showBase && (
          <g>
            <line x1={sx(base)} x2={sx(base)} y1={PAD.top} y2={H - PAD.bottom} className="base" />
            <text x={sx(base) + 4} y={PAD.top + 10}>基準日 {shortDate(BASE_DATE)}</text>
          </g>
        )}
        <path d={path('pv')} className="pv" />
        <path d={path('ac')} className="ac" />
        <path d={path('ev')} className="ev" />
      </svg>
    </section>
  );
}
