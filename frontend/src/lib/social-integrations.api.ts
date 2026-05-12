import api from './api';

export enum SocialPlatform {
  GITHUB = 'GITHUB',
  LEETCODE = 'LEETCODE',
  LINKEDIN = 'LINKEDIN',
  WHATSAPP = 'WHATSAPP',
}

export const socialIntegrationsApi = {
  // Manage candidate social profiles
  createProfile: async (data: {
    candidateId: string;
    githubUrl?: string;
    githubUsername?: string;
    leetcodeUrl?: string;
    leetcodeUsername?: string;
    linkedinUrl?: string;
    whatsappNumber?: string;
  }) => api.post('/social-integrations/profile', data),

  getProfile: async (candidateId: string) =>
    api.get(`/social-integrations/profile/${candidateId}`),

  // Send outreach
  sendOutreach: async (data: {
    candidateId: string;
    jobId?: string;
    platform: SocialPlatform;
    messageType: string;
    messageContent?: string;
    metadata?: any;
  }) => api.post('/social-integrations/outreach', data),

  // GitHub integration
  fetchGitHubStats: async (username: string, candidateId: string) =>
    api.post('/social-integrations/github/fetch', { username, candidateId }),

  // LeetCode integration
  fetchLeetCodeStats: async (username: string, candidateId: string) =>
    api.post('/social-integrations/leetcode/fetch', { username, candidateId }),

  // WhatsApp integration
  sendWhatsAppMessage: async (phoneNumber: string, message: string) =>
    api.post('/social-integrations/whatsapp/send', { phoneNumber, message }),

  // LinkedIn integration
  sendLinkedInInvite: async (data: {
    candidateId: string;
    linkedinUrl?: string;
    messageType: string;
  }) => api.post('/social-integrations/linkedin/invite', data),

  // Get outreach history
  getOutreachHistory: async (candidateId: string, platform?: SocialPlatform) =>
    api.get(`/social-integrations/outreach/${candidateId}`, { params: { platform } }),
};
