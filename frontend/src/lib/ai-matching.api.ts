import api from './api';

export const aiMatchingApi = {
  createMatching: async (data: {
    candidateId: string;
    jobId: string;
    matchScore: number;
    matchProbability?: number;
    reasoning?: string;
    recommendations?: any;
  }) => api.post('/ai-matching', data),

  matchCandidateToJob: async (candidateId: string, jobId: string) =>
    api.post(`/ai-matching/match/${candidateId}/${jobId}`, {}),

  bulkMatch: async (jobId: string, limit?: number) =>
    api.post('/ai-matching/bulk', { jobId, limit }),

  findMatches: async (params: {
    candidateId?: string;
    jobId?: string;
    minScore?: number;
    page?: number;
    limit?: number;
  }) => api.get('/ai-matching/find', { params }),

  getJobMatches: async (jobId: string, limit: number = 20) =>
    api.get(`/ai-matching/job/${jobId}`, { params: { limit } }),

  getCandidateMatches: async (candidateId: string, limit: number = 20) =>
    api.get(`/ai-matching/candidate/${candidateId}`, { params: { limit } }),
};
