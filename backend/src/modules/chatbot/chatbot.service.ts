import { Injectable } from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";

interface ChatThread {
  id: string;
  userId: string;
  title: string;
  messages: Array<{ id: string; role: "user" | "assistant"; content: string; createdAt: Date }>;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class ChatbotService {
  private threads: Map<string, ChatThread> = new Map();
  private userThreads: Map<string, string[]> = new Map();

  async createThread(userId: string) {
    const threadId = uuidv4();
    const thread: ChatThread = {
      id: threadId,
      userId,
      title: "New Chat",
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.threads.set(threadId, thread);
    
    if (!this.userThreads.has(userId)) {
      this.userThreads.set(userId, []);
    }
    this.userThreads.get(userId)!.push(threadId);
    
    return thread;
  }

  async getThreads(userId: string) {
    const threadIds = this.userThreads.get(userId) || [];
    return threadIds.map(id => {
      const thread = this.threads.get(id)!;
      return {
        id: thread.id,
        title: thread.title,
        messagesCount: thread.messages.length,
        lastMessage: thread.messages[thread.messages.length - 1]?.content || "",
        lastUpdate: thread.updatedAt,
      };
    }).sort((a, b) => b.lastUpdate.getTime() - a.lastUpdate.getTime());
  }

  async getThread(threadId: string) {
    return this.threads.get(threadId);
  }

  async sendMessage(threadId: string, message: string, userId: string) {
    const thread = this.threads.get(threadId);
    if (!thread || thread.userId !== userId) {
      throw new Error("Thread not found");
    }

    const userMessage = {
      id: uuidv4(),
      role: "user" as const,
      content: message,
      createdAt: new Date(),
    };
    thread.messages.push(userMessage);

    const assistantResponse = await this.generateResponse(message, thread.messages);
    const assistantMessage = {
      id: uuidv4(),
      role: "assistant" as const,
      content: assistantResponse,
      createdAt: new Date(),
    };
    thread.messages.push(assistantMessage);
    thread.updatedAt = new Date();

    if (thread.messages.length === 1) {
      const words = message.split(" ").slice(0, 6).join(" ");
      thread.title = words.length > 50 ? words.substring(0, 50) + "..." : words;
    }

    return { userMessage, assistantMessage, thread };
  }

  private async generateResponse(userMessage: string, history: any[]): Promise<string> {
    const responses: Record<string, string> = {
      "how do i create a job": "To create a job, navigate to Jobs > New Job, fill in the job details including title, department, requirements, and click Create. You can then publish it to multiple platforms.",
      "how do i add a candidate": "Go to Candidates > New Candidate, enter their information including name, email, phone, and career details. Upload their resume and add relevant tags.",
      "what is the dashboard": "The Dashboard provides an overview of your recruitment pipeline, showing open jobs, candidates, vendors, and recent activity analytics.",
      "can i match resumes": "Yes! Use the Resume Checker to analyze resumes and match them with job descriptions. The AI will calculate a compatibility score.",
      "how do vendors work": "Vendors are recruitment partners. You can assign jobs to vendors, track their submissions, and manage vendor relationships from the Vendors module.",
      "tell me about": "I can help with general questions about the RMS system. Ask about features like job posting, candidate management, resume checking, or analytics.",
      "default": "That is a great question! I can help you with the RMS system. Ask me about job creation, candidate management, resume analysis, vendors, or analytics features. What would you like to know?",
    };

    const lowerMessage = userMessage.toLowerCase();
    for (const [key, value] of Object.entries(responses)) {
      if (lowerMessage.includes(key)) {
        return value;
      }
    }
    
    return responses["default"];
  }

  async deleteThread(threadId: string, userId: string) {
    const thread = this.threads.get(threadId);
    if (!thread || thread.userId !== userId) {
      throw new Error("Not authorized");
    }
    
    this.threads.delete(threadId);
    const userThreads = this.userThreads.get(userId) || [];
    this.userThreads.set(userId, userThreads.filter(id => id !== threadId));
    
    return { success: true };
  }
}