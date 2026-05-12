const fs = require('fs');

// Create directories
['backend/src/modules/chatbot', 'frontend/src/pages/chatbot'].forEach(d => 
  fs.mkdirSync(d, { recursive: true })
);

// BACKEND — Chatbot DTO
fs.writeFileSync(
  'backend/src/modules/chatbot/chatbot.dto.ts',
  `import { IsString, IsOptional, IsUUID } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class SendMessageDto {
  @ApiProperty() @IsString() message: string;
  @ApiPropertyOptional() @IsOptional() @IsString() threadId?: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
  metadata?: Record<string, any>;
}

export interface ChatThread {
  id: string;
  userId: string;
  title: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}`
);

// BACKEND — Chatbot Service
fs.writeFileSync(
  'backend/src/modules/chatbot/chatbot.service.ts',
  `import { Injectable } from "@nestjs/common";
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
}`
);

// BACKEND — Chatbot Controller
fs.writeFileSync(
  'backend/src/modules/chatbot/chatbot.controller.ts',
  `import { Controller, Get, Post, Delete, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ChatbotService } from "./chatbot.service";
import { SendMessageDto } from "./chatbot.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { GetUser } from "../../common/decorators/index";

@ApiTags("Chatbot")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("chatbot")
export class ChatbotController {
  constructor(private service: ChatbotService) {}

  @Post("threads")
  @ApiOperation({ summary: "Create a new chat thread" })
  createThread(@GetUser("id") userId: string) {
    return this.service.createThread(userId);
  }

  @Get("threads")
  @ApiOperation({ summary: "Get all chat threads for user" })
  getThreads(@GetUser("id") userId: string) {
    return this.service.getThreads(userId);
  }

  @Get("threads/:threadId")
  @ApiOperation({ summary: "Get a specific chat thread" })
  getThread(@Param("threadId") threadId: string) {
    return this.service.getThread(threadId);
  }

  @Post("threads/:threadId/messages")
  @ApiOperation({ summary: "Send a message in a thread" })
  sendMessage(
    @Param("threadId") threadId: string,
    @Body() dto: SendMessageDto,
    @GetUser("id") userId: string,
  ) {
    return this.service.sendMessage(threadId, dto.message, userId);
  }

  @Delete("threads/:threadId")
  @ApiOperation({ summary: "Delete a chat thread" })
  deleteThread(@Param("threadId") threadId: string, @GetUser("id") userId: string) {
    return this.service.deleteThread(threadId, userId);
  }
}`
);

// BACKEND — Chatbot Module
fs.writeFileSync(
  'backend/src/modules/chatbot/chatbot.module.ts',
  `import { Module } from "@nestjs/common";
import { ChatbotService } from "./chatbot.service";
import { ChatbotController } from "./chatbot.controller";

@Module({
  providers: [ChatbotService],
  controllers: [ChatbotController],
  exports: [ChatbotService],
})
export class ChatbotModule {}`
);

// FRONTEND — Chatbot API
fs.writeFileSync(
  'frontend/src/lib/chatbot.api.ts',
  `import api from "./api";

export const chatbotApi = {
  createThread: () =>
    api.post("/chatbot/threads", {}).then(r => r.data),
  
  getThreads: () =>
    api.get("/chatbot/threads").then(r => r.data),
  
  getThread: (threadId: string) =>
    api.get(\`/chatbot/threads/\${threadId}\`).then(r => r.data),
  
  sendMessage: (threadId: string, message: string) =>
    api.post(\`/chatbot/threads/\${threadId}/messages\`, { message }).then(r => r.data),
  
  deleteThread: (threadId: string) =>
    api.delete(\`/chatbot/threads/\${threadId}\`).then(r => r.data),
};`
);

// FRONTEND — Chatbot Page
fs.writeFileSync(
  'frontend/src/pages/chatbot/ChatbotPage.tsx',
  `import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { chatbotApi } from "@/lib/chatbot.api";
import { Send, Plus, Trash2, MessageSquare, Clock } from "lucide-react";

export default function ChatbotPage() {
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: threads } = useQuery({
    queryKey: ["chatbot-threads"],
    queryFn: chatbotApi.getThreads,
    refetchInterval: 3000,
  });

  const createThreadMutation = useMutation({
    mutationFn: chatbotApi.createThread,
    onSuccess: (data) => {
      setCurrentThreadId(data.id);
      setMessages([]);
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: (message: string) =>
      chatbotApi.sendMessage(currentThreadId!, message),
    onSuccess: (data) => {
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      setInput("");
    },
  });

  const deleteThreadMutation = useMutation({
    mutationFn: chatbotApi.deleteThread,
    onSuccess: () => {
      setCurrentThreadId(null);
      setMessages([]);
    },
  });

  const handleSendMessage = () => {
    if (input.trim() && currentThreadId) {
      sendMessageMutation.mutate(input);
    }
  };

  const handleNewChat = () => {
    createThreadMutation.mutate();
  };

  const handleSelectThread = (threadId: string) => {
    setCurrentThreadId(threadId);
    chatbotApi.getThread(threadId).then((data) => {
      setMessages(data.messages);
    });
  };

  const handleDeleteThread = (threadId: string) => {
    deleteThreadMutation.mutate(threadId);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex h-screen gap-6">
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={handleNewChat}
            disabled={createThreadMutation.isPending}
            className="w-full flex items-center justify-center gap-2 bg-primary-600 text-white py-2 rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {threads?.map((thread: any) => (
            <div
              key={thread.id}
              className={\`p-3 rounded-lg cursor-pointer transition border border-gray-200 \${
                currentThreadId === thread.id
                  ? "bg-primary-100 border-primary-300"
                  : "bg-gray-50 hover:bg-gray-100"
              }\`}
            >
              <div onClick={() => handleSelectThread(thread.id)}>
                <p className="font-medium text-sm text-gray-900 truncate">{thread.title}</p>
                <p className="text-xs text-gray-500 truncate">{thread.lastMessage}</p>
                <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
                  <Clock className="w-3 h-3" />
                  {new Date(thread.lastUpdate).toLocaleTimeString()}
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteThread(thread.id);
                }}
                className="text-gray-400 hover:text-red-600 p-1 mt-2"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-gray-50">
        {currentThreadId ? (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <MessageSquare className="w-12 h-12 mb-3 opacity-30" />
                  <p>Start a conversation with the AI assistant</p>
                </div>
              )}

              {messages.map((msg: any) => (
                <div
                  key={msg.id}
                  className={\`flex gap-3 \${msg.role === "user" ? "justify-end" : "justify-start"}\`}
                >
                  <div
                    className={\`max-w-xs lg:max-w-md px-4 py-3 rounded-lg \${
                      msg.role === "user"
                        ? "bg-primary-600 text-white rounded-br-none"
                        : "bg-white text-gray-900 border border-gray-200 rounded-bl-none"
                    }\`}
                  >
                    <p className="text-sm">{msg.content}</p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-gray-200 bg-white p-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Ask me anything about RMS..."
                  className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || sendMessageMutation.isPending}
                  className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-lg font-medium">No chat selected</p>
            <p className="text-sm">Create a new chat or select from the list</p>
          </div>
        )}
      </div>
    </div>
  );
}`
);

console.log('');
console.log('✅ Chatbot Module created successfully!');
console.log('');
console.log('Files created:');
console.log('   backend/src/modules/chatbot/chatbot.service.ts');
console.log('   backend/src/modules/chatbot/chatbot.controller.ts');
console.log('   backend/src/modules/chatbot/chatbot.module.ts');
console.log('   backend/src/modules/chatbot/chatbot.dto.ts');
console.log('   frontend/src/lib/chatbot.api.ts');
console.log('   frontend/src/pages/chatbot/ChatbotPage.tsx');
console.log('');
console.log('Next steps:');
console.log('   1. npm install uuid (in backend directory)');
console.log('   2. Add ChatbotModule to backend/src/app.module.ts');
console.log('   3. Add route in frontend/src/App.tsx');
console.log('');
