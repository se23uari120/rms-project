import React, { useEffect, useState } from 'react';
import { aiMatchingApi } from '@/lib/ai-matching.api';

interface AIMatch {
  id: string;
  candidate: { id: string; firstName: string; lastName: string; email: string; skills: string[] };
  job: { id: string; title: string; code: string };
  matchScore: number;
  matchProbability?: number;
  reasoning?: string;
  recommendations?: string[];
}

export const AIMatchingResults = ({ jobId }: { jobId: string }) => {
  const [matches, setMatches] = useState<AIMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [matching, setMatching] = useState(false);

  useEffect(() => { loadMatches(); }, [jobId]);

  const loadMatches = async () => {
    try {
      setLoading(true);
      const response = await aiMatchingApi.getJobMatches(jobId, 20);
      setMatches(response.data);
    } catch (error) {
      console.error('Failed to load matches:', error);
    } finally { setLoading(false); }
  };

  const handleBulkMatch = async () => {
    try {
      setMatching(true);
      await aiMatchingApi.bulkMatch(jobId, 50);
      loadMatches();
    } catch (error) {
      console.error('Bulk matching failed:', error);
    } finally { setMatching(false); }
  };

  return (
    <div className="space-y-4">
      <button onClick={handleBulkMatch} disabled={matching} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700 disabled:opacity-50">
        {matching ? 'Matching Candidates...' : 'Run Bulk Matching'}
      </button>
      {loading ? <p className="text-sm text-gray-500">Loading matches...</p> : (
        <div className="grid gap-4">
          {matches.map((match) => (
            <div key={match.id} className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
              <h4 className="font-semibold text-gray-900">{match.candidate.firstName} {match.candidate.lastName}</h4>
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-gray-500">Match Score</p><p className="text-2xl font-bold">{match.matchScore.toFixed(1)}%</p></div>
                {match.matchProbability && <div><p className="text-xs text-gray-500">Success Probability</p><p className="text-2xl font-bold">{(match.matchProbability * 100).toFixed(1)}%</p></div>}
              </div>
              {match.reasoning && <div className="p-3 bg-green-50 rounded-lg text-sm"><p className="font-semibold mb-1">Reasoning</p><p>{match.reasoning}</p></div>}
              {match.recommendations && match.recommendations.length > 0 && (
                <div className="p-3 bg-amber-50 rounded-lg text-sm">
                  <p className="font-semibold mb-2">Recommendations</p>
                  <ul className="space-y-1">{match.recommendations.map((rec, idx) => <li key={idx} className="flex gap-2"><span>•</span><span>{rec}</span></li>)}</ul>
                </div>
              )}
              <p className="text-xs text-gray-400">Skills: {match.candidate.skills.join(', ')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
