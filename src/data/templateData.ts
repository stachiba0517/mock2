import { Project, Task, TaskStatus } from '../types/Project';

// 初期データ（「初期データに戻す」でもこれに戻る）

const d = (s: string) => new Date(s);

export const templateProjects: Project[] = [
  { id: 'project-1', name: 'Webサイトリニューアル', client: '株式会社ABC商事', description: 'コーポレートサイトの全面リニューアル', startDate: d('2024-01-15'), endDate: d('2024-04-30'), status: 'in-progress', createdAt: d('2024-01-10'), updatedAt: d('2024-03-20') },
  { id: 'project-2', name: 'モバイルアプリ開発', client: '株式会社XYZ', description: 'iOS・Android アプリ。会員管理とプッシュ通知', startDate: d('2024-02-01'), endDate: d('2024-06-15'), status: 'in-progress', createdAt: d('2024-01-25'), updatedAt: d('2024-03-20') },
  { id: 'project-3', name: 'データ分析基盤構築', client: '社内（情報システム部）', description: '売上・在庫データの収集と可視化', startDate: d('2024-03-01'), endDate: d('2024-07-31'), status: 'in-progress', createdAt: d('2024-02-20'), updatedAt: d('2024-03-20') },
  { id: 'project-4', name: 'セキュリティ強化', client: '株式会社ABC商事', description: 'セキュリティ監査と多要素認証の導入', startDate: d('2023-11-01'), endDate: d('2024-01-31'), status: 'completed', createdAt: d('2023-10-15'), updatedAt: d('2024-01-31') }
];

type TaskSeed = [string, string, string, string, string, number, number, number, string, string[]?];

// [id, 案件ID, タスク名, 開始, 終了, 進捗%, 予算, 実績コスト, 担当, 依存]
const seeds: TaskSeed[] = [
  ['task-1-1', 'project-1', '要件定義・設計', '2024-01-15', '2024-01-31', 100, 800000, 820000, '田中太郎'],
  ['task-1-2', 'project-1', 'デザイン制作', '2024-02-01', '2024-02-28', 90, 1200000, 1350000, '佐藤花子', ['task-1-1']],
  ['task-1-3', 'project-1', 'フロントエンド開発', '2024-03-01', '2024-04-15', 30, 2400000, 1100000, '鈴木一郎', ['task-1-2']],
  ['task-1-4', 'project-1', 'バックエンド開発', '2024-03-15', '2024-04-20', 45, 2000000, 800000, '山田次郎', ['task-1-1']],
  ['task-1-5', 'project-1', 'テスト・リリース', '2024-04-15', '2024-04-30', 0, 600000, 0, '田中太郎', ['task-1-3', 'task-1-4']],
  ['task-2-1', 'project-2', 'アプリ要件定義', '2024-02-01', '2024-02-20', 100, 600000, 580000, '高橋美咲'],
  ['task-2-2', 'project-2', 'UIデザイン', '2024-02-15', '2024-03-15', 100, 1000000, 950000, '佐藤花子', ['task-2-1']],
  ['task-2-3', 'project-2', 'iOS開発', '2024-03-01', '2024-05-31', 40, 3000000, 1100000, '渡辺健太', ['task-2-2']],
  ['task-2-4', 'project-2', 'Android開発', '2024-03-01', '2024-05-31', 35, 3000000, 1000000, '小林純子', ['task-2-2']],
  ['task-2-5', 'project-2', 'API開発', '2024-03-15', '2024-05-15', 25, 1800000, 420000, '山田次郎', ['task-2-1']],
  ['task-3-1', 'project-3', 'アーキテクチャ設計', '2024-03-01', '2024-03-31', 50, 900000, 600000, '中村雅之'],
  ['task-3-2', 'project-3', 'データ収集基盤', '2024-04-01', '2024-05-31', 0, 2000000, 0, '森田直樹', ['task-3-1']],
  ['task-3-3', 'project-3', 'ダッシュボード開発', '2024-06-01', '2024-07-31', 0, 1500000, 0, '佐藤花子', ['task-3-2']],
  ['task-4-1', 'project-4', 'セキュリティ監査', '2023-11-01', '2023-11-30', 100, 700000, 680000, '藤井康平'],
  ['task-4-2', 'project-4', '多要素認証導入', '2023-12-01', '2024-01-15', 100, 1500000, 1600000, '高橋美咲', ['task-4-1']],
  ['task-4-3', 'project-4', '脆弱性対応', '2023-12-15', '2024-01-31', 100, 1200000, 1150000, '山田次郎', ['task-4-1']]
];

export const statusOf = (progress: number): TaskStatus =>
  progress >= 100 ? 'completed' : progress > 0 ? 'in-progress' : 'not-started';

export const templateTasks: Task[] = seeds.map(([id, projectId, name, start, end, progress, budget, actualCost, assignee, dependencies]) => ({
  id,
  projectId,
  name,
  description: '',
  startDate: d(start),
  endDate: d(end),
  status: statusOf(progress),
  progress,
  budget,
  actualCost,
  assignee,
  dependencies,
  createdAt: d(start),
  updatedAt: d('2024-03-20')
}));

export const loadTemplateData = () => ({
  projects: templateProjects.map(p => ({ ...p })),
  tasks: templateTasks.map(t => ({ ...t }))
});
