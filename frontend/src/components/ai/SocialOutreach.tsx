import React, { useEffect, useState } from 'react';
import { socialIntegrationsApi, SocialPlatform } from '@/lib/social-integrations.api';

interface SocialProfile {
  candidateId: string;
  githubUrl?: string;
  githubUsername?: string;
  leetcodeUrl?: string;
  leetcodeUsername?: string;
  linkedinUrl?: string;
  whatsappNumber?: string;
  githubStats?: { stats?: { totalRepos?: number; totalStars?: number }; profile?: { followers?: number } };
  leetcodeStats?: { submissions?: { easy?: { count?: number }; medium?: { count?: number }; hard?: { count?: number } }; totalProblems?: number };
}

const Panel = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-xl border border-gray-200 bg-white p-5">
    <h3 className="text-base font-semibold text-gray-900 mb-4">{title}</h3>
    {children}
  </div>
);

export const SocialOutreach = ({ candidateId, jobId }: { candidateId: string; jobId?: string }) => {
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingMessage, setSendingMessage] = useState<SocialPlatform | null>(null);
  const [githubUsername, setGithubUsername] = useState('');
  const [leetcodeUsername, setLeetcodeUsername] = useState('');

  useEffect(() => { loadProfile(); }, [candidateId]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await socialIntegrationsApi.getProfile(candidateId);
      setProfile(response.data);
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchGitHub = async () => {
    try {
      setSendingMessage(SocialPlatform.GITHUB);
      await socialIntegrationsApi.fetchGitHubStats(githubUsername, candidateId);
      loadProfile();
      setGithubUsername('');
    } catch (error) {
      console.error('Failed to fetch GitHub stats:', error);
    } finally { setSendingMessage(null); }
  };

  const handleFetchLeetCode = async () => {
    try {
      setSendingMessage(SocialPlatform.LEETCODE);
      await socialIntegrationsApi.fetchLeetCodeStats(leetcodeUsername, candidateId);
      loadProfile();
      setLeetcodeUsername('');
    } catch (error) {
      console.error('Failed to fetch LeetCode stats:', error);
    } finally { setSendingMessage(null); }
  };

  const handleSendWhatsApp = async () => {
    try {
      setSendingMessage(SocialPlatform.WHATSAPP);
      await socialIntegrationsApi.sendOutreach({ candidateId, jobId, platform: SocialPlatform.WHATSAPP, messageType: 'JOB_ALERT', metadata: { jobId } });
      alert('WhatsApp message sent successfully!');
    } catch (error) {
      console.error('Failed to send WhatsApp:', error);
    } finally { setSendingMessage(null); }
  };

  const handleSendLinkedIn = async () => {
    try {
      setSendingMessage(SocialPlatform.LINKEDIN);
      await socialIntegrationsApi.sendLinkedInInvite({ candidateId, linkedinUrl: profile?.linkedinUrl, messageType: 'CONNECTION_REQUEST' });
      alert('LinkedIn invitation sent!');
    } catch (error) {
      console.error('Failed to send LinkedIn invite:', error);
    } finally { setSendingMessage(null); }
  };

  if (loading) return <p className="text-sm text-gray-500">Loading profile...</p>;

  return (
    <div className="space-y-4">
      <Panel title="GitHub Profile">
        {profile?.githubUsername ? (
          <div>
            <p className="text-sm text-gray-600">Username: <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">{profile.githubUsername}</a></p>
            {profile.githubStats && (
              <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                <div><p className="text-gray-500">Repos</p><p className="font-bold">{profile.githubStats.stats?.totalRepos || 0}</p></div>
                <div><p className="text-gray-500">Stars</p><p className="font-bold">{profile.githubStats.stats?.totalStars || 0}</p></div>
                <div><p className="text-gray-500">Followers</p><p className="font-bold">{profile.githubStats.profile?.followers || 0}</p></div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <input type="text" placeholder="GitHub username" value={githubUsername} onChange={(e) => setGithubUsername(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            <button onClick={handleFetchGitHub} disabled={!githubUsername || sendingMessage === SocialPlatform.GITHUB} className="px-4 py-2 bg-gray-800 text-white rounded-lg text-sm hover:bg-gray-900 disabled:opacity-50">Fetch GitHub Stats</button>
          </div>
        )}
      </Panel>

      <Panel title="LeetCode Profile">
        {profile?.leetcodeUsername ? (
          <div>
            <p className="text-sm text-gray-600">Username: <a href={profile.leetcodeUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">{profile.leetcodeUsername}</a></p>
            {profile.leetcodeStats && (
              <div className="mt-2 grid grid-cols-4 gap-2 text-sm">
                <div><p className="text-gray-500">Easy</p><p className="font-bold">{profile.leetcodeStats.submissions?.easy?.count || 0}</p></div>
                <div><p className="text-gray-500">Medium</p><p className="font-bold">{profile.leetcodeStats.submissions?.medium?.count || 0}</p></div>
                <div><p className="text-gray-500">Hard</p><p className="font-bold">{profile.leetcodeStats.submissions?.hard?.count || 0}</p></div>
                <div><p className="text-gray-500">Total</p><p className="font-bold">{profile.leetcodeStats.totalProblems || 0}</p></div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <input type="text" placeholder="LeetCode username" value={leetcodeUsername} onChange={(e) => setLeetcodeUsername(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            <button onClick={handleFetchLeetCode} disabled={!leetcodeUsername || sendingMessage === SocialPlatform.LEETCODE} className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50">Fetch LeetCode Stats</button>
          </div>
        )}
      </Panel>

      <Panel title="Outreach">
        <div className="grid grid-cols-2 gap-3">
          <button onClick={handleSendWhatsApp} disabled={!profile?.whatsappNumber || sendingMessage === SocialPlatform.WHATSAPP} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">Send WhatsApp</button>
          <button onClick={handleSendLinkedIn} disabled={!profile?.linkedinUrl || sendingMessage === SocialPlatform.LINKEDIN} className="px-4 py-2 bg-blue-700 text-white rounded-lg text-sm hover:bg-blue-800 disabled:opacity-50">Send LinkedIn Invite</button>
        </div>
      </Panel>
    </div>
  );
};
