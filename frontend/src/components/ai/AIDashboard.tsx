import React, { useState } from 'react';
import { AICandidateFilter } from './AICandidateFilter';
import { AIMatchingResults } from './AIMatchingResults';
import { SocialOutreach } from './SocialOutreach';

export const AIDashboard = () => {
  const [selectedTab, setSelectedTab] = useState<'filtering' | 'matching' | 'outreach'>('filtering');
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');

  const tabs = [
    { key: 'filtering', label: 'AI Candidate Filtering' },
    { key: 'matching', label: 'Smart Matching' },
    { key: 'outreach', label: 'Social Outreach' },
  ] as const;

  return (
    <div className="w-full space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-2xl font-bold text-gray-900">AI-Powered Recruitment</h2>
        <p className="text-gray-500 mt-1 text-sm">Leverage AI for intelligent candidate filtering, smart matching, and instant social outreach.</p>
      </div>

      <div className="flex gap-1 border-b border-gray-200">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setSelectedTab(tab.key)}
            className={`px-5 py-2.5 text-sm font-medium transition-colors ${selectedTab === tab.key ? 'border-b-2 border-primary-600 text-primary-600' : 'text-gray-500 hover:text-gray-900'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {selectedTab === 'filtering' && (
        <div className="space-y-4">
          <input type="text" placeholder="Enter Job ID" value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="w-full max-w-sm px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          {selectedJobId && <AICandidateFilter jobId={selectedJobId} />}
        </div>
      )}

      {selectedTab === 'matching' && (
        <div className="space-y-4">
          <input type="text" placeholder="Enter Job ID" value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="w-full max-w-sm px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          {selectedJobId && <AIMatchingResults jobId={selectedJobId} />}
        </div>
      )}

      {selectedTab === 'outreach' && (
        <div className="space-y-4">
          <input type="text" placeholder="Enter Candidate ID" value={selectedCandidateId} onChange={(e) => setSelectedCandidateId(e.target.value)} className="w-full max-w-sm px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          {selectedCandidateId && <SocialOutreach candidateId={selectedCandidateId} jobId={selectedJobId || undefined} />}
        </div>
      )}
    </div>
  );
};
