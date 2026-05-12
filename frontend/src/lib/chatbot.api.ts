import api from "./api";

export const chatbotApi = {
  createThread: () =>
    api.post("/chatbot/threads", {}).then(r => r.data),
  
  getThreads: () =>
    api.get("/chatbot/threads").then(r => r.data),
  
  getThread: (threadId: string) =>
    api.get(`/chatbot/threads/${threadId}`).then(r => r.data),
  
  sendMessage: (threadId: string, message: string) =>
    api.post(`/chatbot/threads/${threadId}/messages`, { message }).then(r => r.data),
  
  deleteThread: (threadId: string) =>
    api.delete(`/chatbot/threads/${threadId}`).then(r => r.data),
};