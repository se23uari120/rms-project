import api from "./api";

export const resumeCheckerApi = {
  analyzeResume: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/resume-checker/analyze", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    }).then(r => r.data);
  },
  
  matchWithJob: (resumeText: string, jobDescription: string) =>
    api.post("/resume-checker/match-job", { resumeText, jobDescription }).then(r => r.data),
};