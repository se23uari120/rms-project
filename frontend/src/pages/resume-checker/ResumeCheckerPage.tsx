import { useState, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { resumeCheckerApi } from "@/lib/resume-checker.api";
import { candidatesApi, SOURCE_LABELS } from "@/lib/candidates.api";
import { Upload, FileText, Check, AlertCircle, Zap, Shield, Sparkles, Target, ArrowRight, Users, Database } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

// Inline X icon (not in lucide-react bundle used here)
const X = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
  </svg>
);

export default function ResumeCheckerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [matchResult, setMatchResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<"analyze" | "search">("analyze");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: searchResults, isLoading: isSearchLoading } = useQuery({
    queryKey: ["semanticSearch", searchQuery],
    queryFn: () => candidatesApi.semanticSearch(searchQuery, 15),
    enabled: activeTab === "search" && searchQuery.length > 0,
  });

  const analyzeMutation = useMutation({
    mutationFn: (f: File) => resumeCheckerApi.analyzeResume(f),
    onSuccess: (data) => {
      setAnalysis(data);
      setMatchResult(null);
    },
  });

  const matchMutation = useMutation({
    mutationFn: () => resumeCheckerApi.matchWithJob(analysis.resumeText || "", jobDescription),
    onSuccess: (data) => setMatchResult(data),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) setFile(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) setFile(droppedFile);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 py-6">
      <div className="flex flex-col items-center text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="w-3 h-3" />
          AI Powered Analysis
        </div>
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Precision Resume Checker</h1>
        <p className="text-slate-500 max-w-xl">Upload your resume for a comprehensive AI-driven analysis, or search the candidate database using Semantic AI.</p>
      </div>

      {/* Tabs */}
      <div className="flex justify-center border-b border-slate-200 mb-8">
        <button 
          onClick={() => setActiveTab("analyze")}
          className={cn("px-6 py-3 font-semibold text-sm border-b-2 transition-colors flex items-center gap-2", activeTab === "analyze" ? "border-emerald-500 text-emerald-600" : "border-transparent text-slate-500 hover:text-slate-700")}
        >
          <Zap className="w-4 h-4" /> AI Resume Analysis
        </button>
        <button 
          onClick={() => setActiveTab("search")}
          className={cn("px-6 py-3 font-semibold text-sm border-b-2 transition-colors flex items-center gap-2", activeTab === "search" ? "border-emerald-500 text-emerald-600" : "border-transparent text-slate-500 hover:text-slate-700")}
        >
          <Database className="w-4 h-4" /> Semantic Database Search
        </button>
      </div>

      {activeTab === "analyze" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div 
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={cn(
              "glass-panel p-8 text-center border-2 border-dashed transition-all cursor-pointer group",
              file ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200 hover:border-primary-400 hover:bg-slate-50/50"
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf,.docx,.txt" />
            <div className="w-16 h-16 rounded-2xl bg-white shadow-subtle flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              {file ? <Check className="w-8 h-8 text-emerald-500" /> : <Upload className="w-8 h-8 text-slate-400" />}
            </div>
            <h3 className="text-lg font-bold text-slate-900">{file ? file.name : "Select Resume"}</h3>
            <p className="text-sm text-slate-500 mt-1">PDF, DOCX or TXT files supported</p>
            
            {file && (
              <Button 
                onClick={(e) => { e.stopPropagation(); analyzeMutation.mutate(file); }}
                loading={analyzeMutation.isPending}
                className="w-full mt-6"
                leftIcon={<Zap className="w-4 h-4" />}
              >
                Analyze with AI
              </Button>
            )}
          </div>

          {analysis && (
            <div className="glass-panel p-6 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center gap-2 text-slate-900 font-bold mb-2">
                <Target className="w-5 h-5 text-primary-600" />
                Job Matching
              </div>
              <p className="text-xs text-slate-500">Paste a Job Description below to calculate your compatibility score.</p>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste Job Description here..."
                className="w-full h-32 p-4 bg-slate-50/50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
              />
              <Button 
                variant="secondary"
                onClick={() => matchMutation.mutate()}
                disabled={!jobDescription}
                loading={matchMutation.isPending}
                className="w-full"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Calculate Match Score
              </Button>
            </div>
          )}
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-7">
          {!analysis && !analyzeMutation.isPending && (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-12 glass-panel border-slate-100 opacity-60">
              <Shield className="w-16 h-16 text-slate-200 mb-4" />
              <h3 className="text-xl font-semibold text-slate-400">Ready for Analysis</h3>
              <p className="text-sm text-slate-400 max-w-xs mt-2">Your AI report will appear here once you upload and analyze a resume.</p>
            </div>
          )}

          {analyzeMutation.isPending && (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center p-12 glass-panel">
              <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
              <h3 className="text-lg font-bold text-slate-900">AI is reading your resume...</h3>
              <p className="text-sm text-slate-500">This usually takes a few seconds.</p>
            </div>
          )}

          {analysis && (
            <div className="space-y-6 animate-in fade-in duration-700">
              <div className="glass-panel p-8 bg-white overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50/50 rounded-full -mr-16 -mt-16 blur-3xl" />
                <div className="flex items-start justify-between relative z-10">
                  <div>
                    <h2 className="text-3xl font-black text-slate-900">{analysis.candidateName}</h2>
                    <p className="text-slate-500 flex items-center gap-2 mt-1">
                      <FileText className="w-4 h-4" />
                      {analysis.experience} Experience
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-black text-primary-600">{analysis.score}<span className="text-lg text-slate-400 font-medium">/100</span></div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">AI ATS Score</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Email</p>
                    <p className="text-sm font-medium text-slate-900 truncate">{analysis.email}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Location</p>
                    <p className="text-sm font-medium text-slate-900 truncate">{analysis.location}</p>
                  </div>
                </div>

                <div className="mt-8">
                  <p className="text-sm font-bold text-slate-900 mb-3">Key Skills Identified</p>
                  <div className="flex flex-wrap gap-2">
                    {analysis.skills.map((s: string) => (
                      <span key={s} className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg shadow-sm">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 mt-8">
                  <div className="space-y-3">
                    <p className="text-sm font-bold text-emerald-600">Strengths</p>
                    {analysis.strengths.map((s: string, i: number) => (
                      <div key={i} className="flex gap-2 text-xs text-slate-600">
                        <Check className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <p className="text-sm font-bold text-amber-600">Growth Areas</p>
                    {analysis.improvements.map((s: string, i: number) => (
                      <div key={i} className="flex gap-2 text-xs text-slate-600">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {matchResult && (
                <div className="glass-panel p-8 bg-slate-900 text-white overflow-hidden relative animate-in zoom-in-95 duration-500">
                  <div className="absolute bottom-0 right-0 w-64 h-64 bg-emerald-500/20 rounded-full -mb-32 -mr-32 blur-3xl" />
                  <div className="flex items-center justify-between mb-8 relative z-10">
                    <h3 className="text-xl font-bold">Job Compatibility</h3>
                    <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur border border-white/10">
                      <span className="text-2xl font-black text-emerald-400">{matchResult.overallMatch}%</span>
                    </div>
                  </div>

                  <div className="space-y-6 relative z-10">
                    <div>
                      <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-4">Skill Match Analysis</p>
                      <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                        {matchResult.skillsMatch?.map((s: any) => (
                          <div key={s.skill} className="flex items-center justify-between py-1 border-b border-white/5">
                            <span className="text-xs text-white/80">{s.skill}</span>
                            {s.found ? <Check className="w-3 h-3 text-emerald-400" /> : <X className="w-3 h-3 text-white/20" />}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-3">AI Recommendations</p>
                      <div className="space-y-2">
                        {matchResult.recommendations?.map((r: string, i: number) => (
                          <div key={i} className="flex gap-3 text-xs text-white/70 leading-relaxed">
                            <Zap className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      ) : (
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="relative w-full">
            <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500" />
            <input 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              placeholder="Ask AI (e.g. 'Frontend dev with React experience')"
              className="w-full pl-12 pr-4 py-4 text-base border border-emerald-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-emerald-50/30 transition-all shadow-sm" 
            />
          </div>

          {isSearchLoading ? (
            <div className="grid grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse h-32" />)}
            </div>
          ) : searchResults?.data?.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 py-16 text-center shadow-sm">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-base">No candidates match this search. Try a different query.</p>
            </div>
          ) : searchResults?.data && searchResults.data.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {searchResults.data.map((c: any) => (
                <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-all">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 text-sm font-bold flex-shrink-0">
                      {c.firstName[0]}{c.lastName[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{c.firstName} {c.lastName}</p>
                      <p className="text-xs text-slate-500 truncate">{c.currentTitle || "—"}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100">
                      {Math.round(c.similarity * 100)}% Match
                    </span>
                    <span className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded-full">{SOURCE_LABELS[c.source as keyof typeof SOURCE_LABELS]}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}