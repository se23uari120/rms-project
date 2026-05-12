import { useState, useEffect, useRef } from "react";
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
              className={`p-3 rounded-lg cursor-pointer transition border border-gray-200 ${
                currentThreadId === thread.id
                  ? "bg-primary-100 border-primary-300"
                  : "bg-gray-50 hover:bg-gray-100"
              }`}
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
                  className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-primary-600 text-white rounded-br-none"
                        : "bg-white text-gray-900 border border-gray-200 rounded-bl-none"
                    }`}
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
}