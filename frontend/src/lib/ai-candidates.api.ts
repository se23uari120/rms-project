import api from './api';

export const aiCandidatesApi = {
  generateScore: async (data: {
    candidateId: string;
    jobId?: string;
    overallScore: number;
    technicalScore: number;
    experienceScore: number;
    skillsMatch: number;
    cultureFit: number;
    matchDetails?: any;
    analysis?: string;
  }) => api.post('/ai-candidates/score', data),

  analyzeCandidate: async (candidateId: string, jobId?: string) =>
    api.post(`/ai-candidates/analyze/${candidateId}`, { jobId }),

  filterCandidates: async (params: {
    jobId?: string;
    minScore?: number;
    page?: number;
    limit?: number;
  }) => api.get('/ai-candidates/filter', { params }),

  getTopCandidates: async (jobId: string, limit: number = 10) =>
    api.get(`/ai-candidates/top/${jobId}`, { params: { limit } }),

  getScoreHistory: async (candidateId: string) =>
    api.get(`/ai-candidates/history/${candidateId}`),
};
