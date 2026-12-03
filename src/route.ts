import { MenuId } from './Menu';

// 画面は URL の # 以降で管理する。ブラウザの戻る・進むに対応
//   #/                       ホーム
//   #/projects               案件一覧
//   #/projects/new           案件の登録
//   #/projects/:id           案件の詳細
//   #/projects/:id/edit      案件の編集
//   #/projects/:id/tasks/new タスクの追加（案件の詳細の上に開く）
//   #/projects/:id/tasks/:t  タスクの編集（同上）
//   #/gantt  #/evm  #/reports

export type Route =
  | { view: 'home' | 'projects' | 'gantt' | 'evm' | 'reports' | 'project-new' }
  | { view: 'project' | 'project-edit'; projectId: string; taskId?: string };

export const parseRoute = (): Route => {
  const parts = window.location.hash.replace('#', '').split('/').filter(Boolean);
  const [first, id, sub, taskId] = parts;
  if (first === 'projects') {
    if (!id) return { view: 'projects' };
    if (id === 'new') return { view: 'project-new' };
    if (sub === 'edit') return { view: 'project-edit', projectId: id };
    if (sub === 'tasks' && taskId) return { view: 'project', projectId: id, taskId };
    return { view: 'project', projectId: id };
  }
  if (first === 'gantt' || first === 'evm' || first === 'reports') return { view: first };
  return { view: 'home' };
};

export const go = (path: string) => {
  if (window.location.hash !== '#' + path) window.location.hash = path;
};

// モーダルを閉じるときは履歴を増やさない（戻るで再び開かないように）
export const replace = (path: string) => window.location.replace('#' + path);

export const menuOf = (route: Route): MenuId =>
  route.view === 'project' || route.view === 'project-edit' || route.view === 'project-new' ? 'projects' : route.view;

export const titleOf = (route: Route) => ({
  home: 'ホーム',
  projects: '案件一覧',
  'project-new': '案件の登録',
  project: route.view === 'project' && route.taskId ? 'タスクの編集' : '案件の詳細',
  'project-edit': '案件の編集',
  gantt: 'ガントチャート',
  evm: 'EVM',
  reports: '集計'
})[route.view];
