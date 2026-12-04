import React, { useEffect, useRef, useState } from 'react';
import Pill from '../Pill';
import { Project, Task } from '../types/Project';
import { BASE_DATE, shortDate, yen, getProjectEVM, getEVMSeries, ProjectEVM } from '../logic';

const ratio = (n: number) => n.toFixed(2);
const fmtDateSlash = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '/');

export default function EVM({ projects, tasks }: { projects: Project[]; tasks: Task[] }) {
  const evms = projects.map(p => getProjectEVM(p, tasks)).filter(e => e.tasks.length > 0);
  const [selectedId, setSelectedId] = useState(() => (evms.find(e => e.judgement !== '完了') || evms[0])?.project.id);
  const selected = evms.find(e => e.project.id === selectedId);

  const total = evms.filter(e => e.judgement !== '完了').reduce(
    (s, e) => ({ bac: s.bac + e.bac, pv: s.pv + e.pv, ev: s.ev + e.ev, ac: s.ac + e.ac, eac: s.eac + e.eac }),
    { bac: 0, pv: 0, ev: 0, ac: 0, eac: 0 }
  );

  return (
    <div className="page evm-page">
      <div className="page-head">
        <h2>EVM</h2>
        <span className="note">基準日 {BASE_DATE.toISOString().slice(0, 10)}</span>
      </div>

      <div className="table-scroll">
        <table className="table cards">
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
                <td data-label="判定"><Pill label={e.judgement} /></td>
                <td data-label="案件" className="wrap strong"><button className="link plain" onClick={() => {
                  setSelectedId(e.project.id);
                  // スマホではグラフが上にあるので、上に戻す
                  if (window.innerWidth <= 640) document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' });
                }}>{e.project.name}</button></td>
                <td data-label="予算" className="num">{yen(e.bac)}</td>
                <td data-label="計画" className="num">{yen(e.pv)}</td>
                <td data-label="出来高" className="num">{yen(e.ev)}</td>
                <td data-label="使った費用" className="num">{yen(e.ac)}</td>
                <td data-label="SPI" className={`num ${e.spi < 0.9 && e.judgement !== '完了' ? 'minus' : ''}`}>{ratio(e.spi)}</td>
                <td data-label="CPI" className={`num ${e.cpi < 0.95 && e.judgement !== '完了' ? 'minus' : ''}`}>{ratio(e.cpi)}</td>
                <td data-label="完成時の見込み" className="num">{yen(e.eac)}</td>
                <td data-label="予算との差" className={`num ${e.variance > 0 ? 'minus strong' : ''}`}>{e.variance > 0 ? '+' : ''}{yen(e.variance)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="blank"></td>
              <td className="strong">進行中の合計</td>
              <td data-label="予算" className="num">{yen(total.bac)}</td>
              <td data-label="計画" className="num">{yen(total.pv)}</td>
              <td data-label="出来高" className="num">{yen(total.ev)}</td>
              <td data-label="使った費用" className="num">{yen(total.ac)}</td>
              <td data-label="SPI" className="num">{total.pv > 0 ? ratio(total.ev / total.pv) : '—'}</td>
              <td data-label="CPI" className="num">{total.ac > 0 ? ratio(total.ev / total.ac) : '—'}</td>
              <td data-label="完成時の見込み" className="num">{yen(total.eac)}</td>
              <td data-label="予算との差" className="num">{total.eac - total.bac > 0 ? '+' : ''}{yen(total.eac - total.bac)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {selected && <EVMChart key={selected.project.id} evm={selected} />}
    </div>
  );
}

const PAD = { left: 52, right: 12, top: 16, bottom: 28 };
// これより狭いグラフでは、数値の枠をグラフの下に出す
const NARROW = 560;

function EVMChart({ evm }: { evm: ProjectEVM }) {
  const points = getEVMSeries(evm);
  const [hover, setHover] = useState<number | null>(null);
  const [W, setW] = useState(900);
  const svgRef = useRef<SVGSVGElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);

  // グラフの幅を画面の幅に合わせる（文字が小さくならないように）
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const fit = () => setW(Math.max(280, Math.round(el.clientWidth)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (points.length < 2) return null;
  const H = W < NARROW ? 240 : 300;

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

  // マウスの位置にいちばん近い日の点を選ぶ
  const pick = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(sx(p.date.getTime()) - x) < Math.abs(sx(points[best].date.getTime()) - x)) best = i;
    });
    setHover(best);
  };
  const hp = hover === null ? null : points[hover];
  const hx = hp ? sx(hp.date.getTime()) : 0;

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
      <div className="chart-area" ref={areaRef}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="evm-chart" role="img" aria-label={`${evm.project.name} のEVMグラフ`}
        onMouseMove={e => pick(e.clientX)} onMouseLeave={() => setHover(null)}
        onTouchStart={e => pick(e.touches[0].clientX)} onTouchMove={e => pick(e.touches[0].clientX)}>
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
        {hp && (
          <g className="hover">
            <line x1={hx} x2={hx} y1={PAD.top} y2={H - PAD.bottom} />
            <circle cx={hx} cy={sy(hp.pv)} r={4} className="pv" />
            {hp.ac !== null && <circle cx={hx} cy={sy(hp.ac)} r={4} className="ac" />}
            {hp.ev !== null && <circle cx={hx} cy={sy(hp.ev)} r={4} className="ev" />}
          </g>
        )}
        <rect x={PAD.left} y={PAD.top} width={W - PAD.left - PAD.right} height={H - PAD.top - PAD.bottom} className="hit" />
      </svg>
      {hp && (
        <div className={`chart-tip ${W < NARROW ? 'below' : hx > W * 0.6 ? 'left' : ''}`} style={W < NARROW ? undefined : { left: `${(hx / W) * 100}%` }}>
          <div className="tip-date">{fmtDateSlash(hp.date)}</div>
          <dl>
            <dt><i className="c-pv" />計画（PV）</dt><dd>{yen(hp.pv)}</dd>
            <dt><i className="c-ev" />出来高（EV）</dt><dd>{hp.ev !== null ? yen(hp.ev) : '—'}</dd>
            <dt><i className="c-ac" />使った費用（AC）</dt><dd>{hp.ac !== null ? yen(hp.ac) : '—'}</dd>
            {hp.ev !== null && hp.pv > 0 && <><dt>SPI</dt><dd>{ratio(hp.ev / hp.pv)}</dd></>}
            {hp.ev !== null && hp.ac !== null && hp.ac > 0 && <><dt>CPI</dt><dd>{ratio(hp.ev / hp.ac)}</dd></>}
            <dt><i className="c-bac" />予算（BAC）</dt><dd>{yen(evm.bac)}</dd>
          </dl>
        </div>
      )}
      </div>
    </section>
  );
}
