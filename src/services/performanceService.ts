import apiClient from './apiClient';

export interface PerformanceProjectRef {
  id: string;
  code: string | null;
  name: string;
}

export interface PerformanceAppraisalItem {
  employeeId: string;
  empId: string;
  name: string;
  department: string;
  role: string;
  projects: PerformanceProjectRef[];
  assignedGoals: number;
  completedGoals: number;
  score: number | null;
  rating: number | null;
  reviewCycle: string;
  status: 'Completed' | 'Pending' | 'In Review';
  kpiSummary: string;
  lastReviewedBy?: string | null;
  lastReviewedById?: string | null;
  lastReviewedAt?: string | null;
  canReview: boolean;
  reviewLockReason?: string | null;
}

export interface PerformanceSummary {
  averagePerformance: number;
  topPerformers: number;
  pendingAppraisals: number;
  targetAchievementPct: number;
}

export interface PerformanceListResponse {
  reviewCycle: string;
  isProjectManagerScope: boolean;
  items: PerformanceAppraisalItem[];
  summary: PerformanceSummary;
}

export interface ReviewPerformancePayload {
  rating?: number | null;
  status: 'Completed' | 'Pending' | 'In Review';
  kpiSummary?: string;
  reviewCycle?: string;
}

export interface MyPerformanceReview {
  reviewCycle: string;
  status: 'Completed' | 'Pending' | 'In Review';
  projects?: string[];
  rating?: number | null;
  kpiSummary?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
}

export const performanceService = {
  async getAll(reviewCycle?: string): Promise<PerformanceListResponse> {
    const res = await apiClient.get<PerformanceListResponse>('/performance', {
      params: reviewCycle ? { reviewCycle } : undefined,
    });
    return res.data;
  },

  async review(employeeId: string, payload: ReviewPerformancePayload) {
    const res = await apiClient.put(`/performance/${employeeId}/review`, payload);
    return res.data;
  },

  async getMyReview(): Promise<MyPerformanceReview> {
    const res = await apiClient.get<MyPerformanceReview>('/performance/me');
    return res.data;
  },
};
