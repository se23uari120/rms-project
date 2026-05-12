import React, { useEffect, useState } from 'react';
import { aiCandidatesApi } from '@/lib/ai-candidates.api';

export const AICandidateFilter = ({ jobId }: { jobId: string }) => {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [minScore, setMinScore] = useState(70);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadCandidates(); }, [jobId, minScore]);

  const loadCandidates = async () => {
    try {
      setLoading(true);
      const response = await aiCandidatesApi.filterCandidates({ jobId, minScore, limit: 20 });
      setCandidates(response.data);
    } catch (error) {
      console.error('Failed to load candidates:', error);
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-4 items-center">
        <label className="text-sm font-medium text-gray-700">Min AI Score:</label>
        <input type="range" min="0" max="100" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} className="w-48" />
        <span className="text-sm font-bold text-gray-900">{minScore}/100</span>
      </div>
      {loading ? <p className="text-sm text-gray-500">Loading candidates...</p> : (
        <div className="grid gap-4">
          {candidates.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <h4 className="font-semibold text-gray-900 mb-3">{item.candidate?.firstName} {item.candidate?.lastName}</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-gray-500">Overall Score</p><p className="text-2xl font-bold">{item.overallScore?.toFixed(1)}/100</p></div>
                <div><p className="text-gray-500">Skills Match</p><p className="text-2xl font-bold">{item.skillsMatch?.toFixed(1)}/100</p></div>
                <div><p className="text-gray-500">Experience</p><p className="text-2xl font-bold">{item.experienceScore?.toFixed(1)}/100</p></div>
                <div><p className="text-gray-500">Culture Fit</p><p className="text-2xl font-bold">{item.cultureFit?.toFixed(1)}/100</p></div>
              </div>
              {item.analysis && <div className="mt-3 p-3 bg-blue-50 rounded-lg text-sm"><p className="font-semibold mb-1">AI Analysis</p><p>{item.analysis}</p></div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
