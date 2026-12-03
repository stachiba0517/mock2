import React from 'react';

// 区分・状態の色分け
const colors: { [label: string]: string } = {
  計画中: 'gray',
  進行中: 'blue',
  完了: 'green',
  保留: 'orange',
  未開始: 'gray',
  順調: 'green',
  遅れ: 'red',
  期限超過: 'red',
  予算超過: 'red',
  タスクなし: 'gray'
};

export default function Pill({ label }: { label: string }) {
  return <span className={`pill pill-${colors[label] || 'gray'}`}>{label}</span>;
}
