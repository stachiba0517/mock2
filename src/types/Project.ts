export type ProjectStatus = 'planning' | 'in-progress' | 'completed' | 'on-hold';
export type TaskStatus = 'not-started' | 'in-progress' | 'completed';

export interface Project {
  id: string;
  name: string;
  client: string;
  description: string;
  startDate: Date;
  endDate: Date;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Task {
  id: string;
  projectId: string;
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  status: TaskStatus;
  progress: number;    // 0-100
  budget: number;      // 予算（円）
  actualCost: number;  // 実績コスト（円）
  assignee?: string;
  dependencies?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export const projectStatusLabel: { [key in ProjectStatus]: string } = {
  planning: '計画中',
  'in-progress': '進行中',
  completed: '完了',
  'on-hold': '保留'
};

export const taskStatusLabel: { [key in TaskStatus]: string } = {
  'not-started': '未開始',
  'in-progress': '進行中',
  completed: '完了'
};
