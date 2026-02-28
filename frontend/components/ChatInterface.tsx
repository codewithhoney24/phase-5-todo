'use client';

import { useState, useRef, useEffect } from 'react';
import { useChatKit } from '@/contexts/ChatKitContext';
import { Send, Sparkles, MessageCircle, Plus, TrendingUp, ShoppingCart, PiggyBank, LayoutDashboard, Calendar, Flag, Tag } from 'lucide-react';
import TaskManagement from './TaskManagement';

interface ChatInterfaceProps {
  userId: string;
}

export default function ChatInterface({ userId }: ChatInterfaceProps) {
  const {
    session,
    messages,
    tasks,
    financeSummary,
    sendMessage,
    createNewChat,
    isPending
  } = useChatKit();

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [view, setView] = useState<'chat' | 'tasks'>('chat'); // Added view state
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input;
    setInput('');
    setIsLoading(true);

    try {
      await sendMessage(userMessage);
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (command: string) => {
    setInput(command);
    setTimeout(() => handleSend(), 100);
  };

  if (isPending) {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-gray-900 to-black items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mb-4"></div>
        <p className="text-amber-400 text-sm">Loading your assistant...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-gray-900 to-black items-center justify-center p-8">
        <div className="text-center bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-amber-500/20 p-8 max-w-md">
          <Sparkles className="w-16 h-16 mx-auto mb-4 text-amber-400" />
          <h3 className="text-xl font-bold text-amber-400 mb-2">Authentication Required</h3>
          <p className="text-amber-300/60 mb-6">Please log in to access your AI Finance Assistant</p>
          <button
            onClick={() => window.location.href = '/login'}
            className="bg-gradient-to-r from-amber-500 to-orange-600 text-black font-bold px-6 py-3 rounded-xl hover:from-amber-600 hover:to-orange-700 transition-all"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const pendingTasksCount = tasks.filter(t => t.status === 'pending').length;

  // Render the selected view
  if (view === 'tasks') {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-gray-900 to-black relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        {/* Task Management Header */}
        <div className="relative z-10 p-4 border-b border-amber-500/10 bg-black/20 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/50">
                <LayoutDashboard className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">Task Management</h3>
                <p className="text-[10px] text-amber-500/60">
                  {tasks.length} total tasks, {pendingTasksCount} pending
                </p>
              </div>
            </div>

            <button
              onClick={() => setView('chat')}
              className="flex items-center gap-1 bg-gradient-to-r from-blue-500/20 to-purple-500/20 hover:from-blue-500/30 hover:to-purple-500/30 text-blue-400 px-3 py-2 rounded-xl text-xs font-bold border border-blue-500/20 transition-all"
            >
              <Sparkles className="w-3 h-3" />
              Chat
            </button>
          </div>
        </div>

        {/* Task Management Content */}
        <div className="relative z-10 flex-1 overflow-y-auto p-4 md:p-6">
          <TaskManagement userId={userId} />
        </div>
      </div>
    );
  }

  // Chat view
  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-gray-900 to-black relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* Chat Header */}
      <div className="relative z-10 p-4 border-b border-amber-500/10 bg-black/20 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/50">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">AI Finance Assistant</h3>
              <p className="text-[10px] text-amber-500/60">
                {pendingTasksCount > 0 ? `${pendingTasksCount} pending tasks` : 'All caught up!'}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            {/* Task Management Button */}
            <button
              onClick={() => setView('tasks')}
              className="flex items-center gap-1 bg-gradient-to-r from-blue-500/20 to-purple-500/20 hover:from-blue-500/30 hover:to-purple-500/30 text-blue-400 px-3 py-2 rounded-xl text-xs font-bold border border-blue-500/20 transition-all"
            >
              <LayoutDashboard className="w-3 h-3" />
              Tasks
            </button>
            
            <button
              onClick={createNewChat}
              className="flex items-center gap-1 bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-400 px-3 py-2 rounded-xl text-xs font-bold border border-amber-500/20 transition-all"
            >
              <Plus className="w-3 h-3" />
              New
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="relative z-10 p-4 grid grid-cols-3 gap-2 border-b border-amber-500/10 bg-black/10">
        <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-green-500/10">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-3 h-3 text-green-400" />
            <p className="text-[9px] text-green-400/60 uppercase font-bold">Income</p>
          </div>
          <p className="text-sm font-bold text-green-400">${financeSummary.totalIncome.toFixed(0)}</p>
        </div>

        <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-red-500/10">
          <div className="flex items-center gap-2 mb-1">
            <ShoppingCart className="w-3 h-3 text-red-400" />
            <p className="text-[9px] text-red-400/60 uppercase font-bold">Expense</p>
          </div>
          <p className="text-sm font-bold text-red-400">${financeSummary.totalExpense.toFixed(0)}</p>
        </div>

        <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-blue-500/10">
          <div className="flex items-center gap-2 mb-1">
            <PiggyBank className="w-3 h-3 text-blue-400" />
            <p className="text-[9px] text-blue-400/60 uppercase font-bold">Balance</p>
          </div>
          <p className="text-sm font-bold text-amber-400">${financeSummary.balance.toFixed(0)}</p>
        </div>
      </div>

      {/* Messages Area */}
      <div className="relative z-10 flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center">
            <div className="text-center max-w-md">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 text-amber-500/30" />
              <h4 className="text-lg font-bold text-amber-400 mb-2">Welcome to Finance Buddy!</h4>
              <p className="text-amber-300/60 text-sm mb-6">Your intelligent assistant for financial management</p>

              <div className="text-left space-y-2 text-xs text-amber-400/50 bg-white/5 backdrop-blur-sm rounded-2xl p-4 border border-amber-500/10">
                <p className="font-bold text-amber-400 mb-2">💡 Quick Start:</p>
                <p className="pl-4">• "Show my pending tasks"</p>
                <p className="pl-4">• "What's my finance summary?"</p>
                <p className="pl-4">• "Show tasks by category"</p>
                <p className="pl-4">• "How much did I spend?"</p>
              </div>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] px-4 md:px-5 py-3 rounded-2xl text-sm leading-relaxed shadow-lg ${
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-black font-semibold rounded-br-none'
                  : 'bg-white/5 backdrop-blur-xl text-amber-100 border border-amber-500/10 rounded-bl-none'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>
              <div
                className={`text-[9px] mt-2 ${
                  msg.role === 'user' ? 'text-black/60' : 'text-amber-500/40'
                }`}
              >
                {new Date(msg.timestamp).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 backdrop-blur-xl border border-amber-500/10 rounded-2xl rounded-bl-none px-5 py-3">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce delay-100"></span>
                  <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce delay-200"></span>
                </div>
                <span className="text-xs text-amber-400">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick Actions */}
      <div className="relative z-10 px-4 pb-2">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleQuickAction('show my pending tasks')}
            className="text-[10px] px-3 py-1.5 rounded-lg bg-white/5 border border-amber-400/20 text-amber-400/80 hover:bg-amber-500/10 hover:text-amber-300 transition-all"
          >
            📋 Pending
          </button>
          <button
            onClick={() => handleQuickAction('finance summary')}
            className="text-[10px] px-3 py-1.5 rounded-lg bg-white/5 border border-amber-400/20 text-amber-400/80 hover:bg-amber-500/10 hover:text-amber-300 transition-all"
          >
            💰 Summary
          </button>
          <button
            onClick={() => handleQuickAction('show tasks by category')}
            className="text-[10px] px-3 py-1.5 rounded-lg bg-white/5 border border-amber-400/20 text-amber-400/80 hover:bg-amber-500/10 hover:text-amber-300 transition-all"
          >
            📂 Categories
          </button>
          <button
            onClick={() => handleQuickAction('show high priority tasks')}
            className="text-[10px] px-3 py-1.5 rounded-lg bg-white/5 border border-amber-400/20 text-amber-400/80 hover:bg-amber-500/10 hover:text-amber-300 transition-all"
          >
            🔺 High Priority
          </button>
          <button
            onClick={() => handleQuickAction('show tasks due this week')}
            className="text-[10px] px-3 py-1.5 rounded-lg bg-white/5 border border-amber-400/20 text-amber-400/80 hover:bg-amber-500/10 hover:text-amber-300 transition-all"
          >
            📅 Due Soon
          </button>
          <button
            onClick={() => handleQuickAction('help')}
            className="text-[10px] px-3 py-1.5 rounded-lg bg-white/5 border border-amber-400/20 text-amber-400/80 hover:bg-amber-500/10 hover:text-amber-300 transition-all"
          >
            ❓ Help
          </button>
        </div>
      </div>

      {/* Input Area */}
      <div className="relative z-10 p-4 bg-black/30 backdrop-blur-xl border-t border-amber-500/10">
        <div className="flex gap-2 md:gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Ask me anything about your finances..."
            disabled={isLoading}
            className="flex-1 bg-white/5 border border-amber-400/20 rounded-xl px-4 md:px-5 py-3 outline-none focus:border-amber-400/50 transition-all text-sm text-white placeholder:text-amber-500/30 disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 disabled:from-gray-600 disabled:to-gray-700 px-4 md:px-6 py-3 rounded-xl font-bold text-sm transition-all shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        <p className="text-[9px] text-amber-500/30 mt-2 text-center font-bold">
          ⚡ Powered by FinanceTodo AI Engine
        </p>
      </div>
    </div>
  );
}