export interface EVMData {
  date: Date;
  plannedValue: number; // PV - 計画価値
  earnedValue: number; // EV - 出来高価値
  actualCost: number; // AC - 実績コスト
}

export interface EVMMetrics {
  // 基本指標
  pv: number; // Planned Value (計画価値)
  ev: number; // Earned Value (出来高価値)
  ac: number; // Actual Cost (実績コスト)
  
  // 差異指標
  cv: number; // Cost Variance (コスト差異) = EV - AC
  sv: number; // Schedule Variance (スケジュール差異) = EV - PV
  
  // パフォーマンス指標
  cpi: number; // Cost Performance Index (コスト効率指数) = EV / AC
  spi: number; // Schedule Performance Index (スケジュール効率指数) = EV / PV
  
  // 予測指標
  bac: number; // Budget at Completion (完成時予算)
  etc: number; // Estimate to Complete (完成までの予測コスト)
  eac: number; // Estimate at Completion (完成時コスト予測)
  tcpi: number; // To-Complete Performance Index (完成までに必要な効率指数)
  
  // 進捗率
  progressPercentage: number;
}

export interface ProjectEVM {
  projectId: string;
  projectName: string;
  startDate: Date;
  endDate: Date;
  totalBudget: number;
  currentDate: Date;
  evmData: EVMData[];
  metrics: EVMMetrics;
}

export interface EVMConfig {
  showTrendLines: boolean;
  showProjections: boolean;
  currency: string;
  dateFormat: string;
}
