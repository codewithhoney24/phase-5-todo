'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  roomId: string;
}

interface Room {
  id: string;
  name: string;
  timestamp: Date;
  lastMessage?: string;
  isActive: boolean;
}

interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  amount?: number;
  status: 'pending' | 'in_progress' | 'completed';
  dueDate?: Date;
  remindAt?: Date; // When to send reminder
  recurrencePattern?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'; // Recurring task pattern
  recurrenceParentId?: string; // For recurring tasks, link to original
  priority: 'low' | 'medium' | 'high' | 'urgent';
  tags: string[]; // Array of tags
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

interface FinanceSummary {
  totalIncome: number;
  totalExpense: number;
  totalSavings: number;
  balance: number;
  pendingBills: number;
  categoryBreakdown: Record<string, number>;
}

interface ChatKitContextType {
  session: any;
  messages: Message[];
  rooms: Room[];
  currentRoomId: string | null;
  tasks: Task[];
  financeSummary: FinanceSummary;
  sendMessage: (content: string) => Promise<void>;
  createNewChat: () => Promise<void>;
  loadRoomMessages: (roomId: string) => Promise<void>;
  addTask: (task: Partial<Task>) => Promise<void>;
  updateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  getTasksByStatus: (status: 'pending' | 'completed') => Task[];
  getTasksByCategory: (category: string) => Task[];
  isPending: boolean;
}

const ChatKitContext = createContext<ChatKitContextType | undefined>(undefined);

export const ChatKitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [financeSummary, setFinanceSummary] = useState<FinanceSummary>({
    totalIncome: 0,
    totalExpense: 0,
    totalSavings: 0,
    balance: 0,
    pendingBills: 0,
    categoryBreakdown: {},
  });
  const [isPending, setIsPending] = useState(true);

  // Initialize session and load data
  useEffect(() => {
    const initializeApp = async () => {
      setIsPending(true);
      try {
        // Check authentication
        const token = localStorage.getItem('token');
        const userId = localStorage.getItem('userId');
        
        if (token && userId) {
          setSession({ userId, token });
          
          // Load existing rooms
          await loadRooms(userId);
          
          // Load tasks
          await loadTasks(userId);
          
          // Create default room if none exists
          const storedRooms = JSON.parse(localStorage.getItem(`rooms_${userId}`) || '[]');
          if (storedRooms.length === 0) {
            await createNewChat();
          } else {
            setCurrentRoomId(storedRooms[0].id);
            await loadRoomMessages(storedRooms[0].id);
          }
        }
      } catch (error) {
        console.error('Initialization error:', error);
      } finally {
        setIsPending(false);
      }
    };

    initializeApp();
  }, []);

  // Load rooms from localStorage
  const loadRooms = async (userId: string) => {
    const storedRooms = JSON.parse(localStorage.getItem(`rooms_${userId}`) || '[]');
    const roomsWithDates = storedRooms.map((room: any) => ({
      ...room,
      timestamp: new Date(room.timestamp),
    }));
    setRooms(roomsWithDates);
  };

  // Load tasks and calculate finance summary
  const loadTasks = async (userId: string) => {
    const storedTasks = JSON.parse(localStorage.getItem(`tasks_${userId}`) || '[]');
    const tasksWithDates = storedTasks.map((task: any) => ({
      ...task,
      createdAt: new Date(task.createdAt),
      updatedAt: new Date(task.updatedAt || task.createdAt), // Use createdAt if updatedAt doesn't exist
      dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
      remindAt: task.remindAt ? new Date(task.remindAt) : undefined,
      tags: task.tags || [], // Ensure tags array exists
      priority: task.priority || 'medium', // Ensure priority exists
      recurrencePattern: task.recurrencePattern || 'none', // Ensure recurrence pattern exists
    }));
    setTasks(tasksWithDates);
    calculateFinanceSummary(tasksWithDates);
  };

  // Calculate finance summary from tasks
  const calculateFinanceSummary = (taskList: Task[]) => {
    const summary: FinanceSummary = {
      totalIncome: 0,
      totalExpense: 0,
      totalSavings: 0,
      balance: 0,
      pendingBills: 0,
      categoryBreakdown: {},
    };

    taskList.forEach(task => {
      const amount = task.amount || 0;
      
      // Category breakdown
      if (!summary.categoryBreakdown[task.category]) {
        summary.categoryBreakdown[task.category] = 0;
      }
      summary.categoryBreakdown[task.category] += amount;

      // Calculate by category
      if (task.category === 'Income') {
        summary.totalIncome += amount;
      } else if (task.category === 'Savings' || task.category === 'Investment') {
        summary.totalSavings += amount;
      } else {
        summary.totalExpense += amount;
      }

      // Count pending bills
      if (task.category === 'Bill' && task.status === 'pending') {
        summary.pendingBills++;
      }
    });

    summary.balance = summary.totalIncome - summary.totalExpense - summary.totalSavings;
    setFinanceSummary(summary);
  };

  // Create new chat room
  const createNewChat = async () => {
    if (!session?.userId) return;

    const newRoom: Room = {
      id: `room_${Date.now()}`,
      name: `Chat ${rooms.length + 1}`,
      timestamp: new Date(),
      isActive: true,
    };

    const updatedRooms = [newRoom, ...rooms];
    setRooms(updatedRooms);
    setCurrentRoomId(newRoom.id);
    setMessages([]);

    // Save to localStorage
    localStorage.setItem(`rooms_${session.userId}`, JSON.stringify(updatedRooms));

    // Welcome message
    const welcomeMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content: 'Hello! I\'m your Finance Buddy AI. I can help you manage tasks, track finances, and provide insights. Try asking:\n\n• "Show my pending tasks"\n• "What\'s my finance summary?"\n• "Add a new expense"\n• "Show tasks by category"',
      timestamp: new Date(),
      roomId: newRoom.id,
    };

    setMessages([welcomeMessage]);
    localStorage.setItem(`messages_${newRoom.id}`, JSON.stringify([welcomeMessage]));
  };

  // Load messages for a specific room
  const loadRoomMessages = async (roomId: string) => {
    const storedMessages = JSON.parse(localStorage.getItem(`messages_${roomId}`) || '[]');
    const messagesWithDates = storedMessages.map((msg: any) => ({
      ...msg,
      timestamp: new Date(msg.timestamp),
    }));
    setMessages(messagesWithDates);
    setCurrentRoomId(roomId);
  };

  // Process AI response based on user input
  const processAIResponse = async (userMessage: string): Promise<string> => {
    const lowerMessage = userMessage.toLowerCase();

    // Show tasks
    if (lowerMessage.includes('show') && lowerMessage.includes('task')) {
      if (lowerMessage.includes('pending')) {
        const pendingTasks = tasks.filter(t => t.status === 'pending');
        if (pendingTasks.length === 0) return '✅ Great! You have no pending tasks.';

        return `📋 **Pending Tasks (${pendingTasks.length})**\n\n${pendingTasks.map((t, i) =>
          `${i + 1}. ${t.title}\n   Category: ${t.category}\n   ${t.amount ? `Amount: $${t.amount}` : ''}\n   ${t.dueDate ? `Due: ${new Date(t.dueDate).toLocaleDateString()}` : ''}\n   ${t.priority ? `Priority: ${t.priority.toUpperCase()}` : ''}\n   ${t.tags && t.tags.length > 0 ? `Tags: ${t.tags.join(', ')}` : ''}`
        ).join('\n\n')}`;
      }

      if (lowerMessage.includes('completed')) {
        const completedTasks = tasks.filter(t => t.status === 'completed');
        if (completedTasks.length === 0) return 'You haven\'t completed any tasks yet.';

        return `✅ **Completed Tasks (${completedTasks.length})**\n\n${completedTasks.map((t, i) =>
          `${i + 1}. ${t.title}\n   Category: ${t.category}\n   ${t.amount ? `Amount: $${t.amount}` : ''}\n   ${t.priority ? `Priority: ${t.priority.toUpperCase()}` : ''}`
        ).join('\n\n')}`;
      }

      // All tasks
      if (tasks.length === 0) return 'You have no tasks yet. Try adding one!';

      return `📋 **All Tasks (${tasks.length})**\n\n${tasks.map((t, i) =>
        `${i + 1}. ${t.title} - ${t.status === 'pending' ? '⏳ Pending' : t.status === 'in_progress' ? '🔄 In Progress' : '✅ Completed'}\n   Category: ${t.category}\n   ${t.amount ? `Amount: $${t.amount}` : ''}\n   ${t.dueDate ? `Due: ${new Date(t.dueDate).toLocaleDateString()}` : ''}\n   ${t.priority ? `Priority: ${t.priority.toUpperCase()}` : ''}\n   ${t.tags && t.tags.length > 0 ? `Tags: ${t.tags.join(', ')}` : ''}`
      ).join('\n\n')}`;
    }

    // Show tasks by priority
    if (lowerMessage.includes('priority')) {
      const priorityParam = lowerMessage.match(/(low|medium|high|urgent)/)?.[0]?.toLowerCase();
      if (priorityParam) {
        const priorityTasks = tasks.filter(t => t.priority === priorityParam);
        if (priorityTasks.length === 0) return `No ${priorityParam} priority tasks found.`;

        return `📋 **${priorityParam.toUpperCase()} Priority Tasks (${priorityTasks.length})**\n\n${priorityTasks.map((t, i) =>
          `${i + 1}. ${t.title}\n   Category: ${t.category}\n   Status: ${t.status}\n   ${t.amount ? `Amount: $${t.amount}` : ''}\n   ${t.dueDate ? `Due: ${new Date(t.dueDate).toLocaleDateString()}` : ''}`
        ).join('\n\n')}`;
      }
    }

    // Show tasks by tags
    if (lowerMessage.includes('tag') || lowerMessage.includes('tags')) {
      const tagParam = lowerMessage.match(/tag[s]?\s+([a-zA-Z0-9_-]+)/)?.[1];
      if (tagParam) {
        const taggedTasks = tasks.filter(t => t.tags && t.tags.includes(tagParam));
        if (taggedTasks.length === 0) return `No tasks found with tag "${tagParam}".`;

        return `🏷️ **Tasks with tag "${tagParam}" (${taggedTasks.length})**\n\n${taggedTasks.map((t, i) =>
          `${i + 1}. ${t.title}\n   Category: ${t.category}\n   Status: ${t.status}\n   Priority: ${t.priority.toUpperCase()}\n   ${t.amount ? `Amount: $${t.amount}` : ''}`
        ).join('\n\n')}`;
      }
    }

    // Show tasks by due date
    if (lowerMessage.includes('due') && (lowerMessage.includes('date') || lowerMessage.includes('today') || lowerMessage.includes('this week'))) {
      let dueTasks;
      
      if (lowerMessage.includes('today')) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        dueTasks = tasks.filter(t => 
          t.dueDate && 
          t.dueDate >= today && 
          t.dueDate < tomorrow &&
          t.status !== 'completed'
        );
      } else if (lowerMessage.includes('week')) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        
        dueTasks = tasks.filter(t => 
          t.dueDate && 
          t.dueDate >= today && 
          t.dueDate < nextWeek &&
          t.status !== 'completed'
        );
      } else {
        // All upcoming due tasks
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        dueTasks = tasks.filter(t => 
          t.dueDate && 
          t.dueDate >= today &&
          t.status !== 'completed'
        );
      }
      
      if (dueTasks.length === 0) return 'No upcoming tasks with due dates.';
      
      return `📅 **Upcoming Due Tasks (${dueTasks.length})**\n\n${dueTasks.sort((a, b) => (a.dueDate?.getTime() || 0) - (b.dueDate?.getTime() || 0)).map((t, i) =>
        `${i + 1}. ${t.title}\n   Category: ${t.category}\n   Due: ${t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No due date'}\n   Priority: ${t.priority.toUpperCase()}\n   Status: ${t.status}`
      ).join('\n\n')}`;
    }

    // Finance summary
    if (lowerMessage.includes('finance') || lowerMessage.includes('summary') || lowerMessage.includes('balance')) {
      return `💰 **Financial Summary**\n\n` +
        `💵 Total Income: $${financeSummary.totalIncome.toFixed(2)}\n` +
        `💸 Total Expenses: $${financeSummary.totalExpense.toFixed(2)}\n` +
        `🏦 Savings: $${financeSummary.totalSavings.toFixed(2)}\n` +
        `💳 Current Balance: $${financeSummary.balance.toFixed(2)}\n` +
        `📊 Pending Bills: ${financeSummary.pendingBills}\n\n` +
        `**Category Breakdown:**\n${Object.entries(financeSummary.categoryBreakdown)
          .map(([cat, amt]) => `• ${cat}: $${amt.toFixed(2)}`)
          .join('\n')}`;
    }

    // Show tasks by category
    if (lowerMessage.includes('category')) {
      const categories = [...new Set(tasks.map(t => t.category))];
      if (categories.length === 0) return 'No tasks found in any category.';

      return `📂 **Tasks by Category**\n\n${categories.map(cat => {
        const catTasks = tasks.filter(t => t.category === cat);
        return `**${cat}** (${catTasks.length})\n${catTasks.map(t =>
          `  • ${t.title} - ${t.status}\n    ${t.priority ? `Priority: ${t.priority.toUpperCase()}, ` : ''}${t.dueDate ? `Due: ${new Date(t.dueDate).toLocaleDateString()}` : ''}`
        ).join('\n')}`;
      }).join('\n\n')}`;
    }

    // Add task guidance
    if (lowerMessage.includes('add') && (lowerMessage.includes('task') || lowerMessage.includes('expense') || lowerMessage.includes('bill'))) {
      return `To add a task, please provide:\n\n` +
        `📝 Title\n` +
        `📂 Category (Income, Expense, Bill, Savings, etc.)\n` +
        `💵 Amount (if applicable)\n` +
        `📅 Due date (optional)\n` +
        `🔔 Reminder time (optional)\n` +
        `🔄 Recurrence pattern (none, daily, weekly, monthly, yearly)\n` +
        `🔺 Priority (low, medium, high, urgent)\n` +
        `🏷️ Tags (comma-separated, optional)\n\n` +
        `Example: "Add task: Pay rent, Category: Bill, Amount: 1200, Due: 2026-02-15, Priority: high, Tags: housing, monthly"`;
    }

    // Help
    if (lowerMessage.includes('help') || lowerMessage === 'hi' || lowerMessage === 'hello') {
      return `👋 **Welcome to Finance Buddy AI!**\n\n` +
        `I can help you with:\n\n` +
        `📋 **Task Management**\n` +
        `• Show my pending tasks\n` +
        `• Show completed tasks\n` +
        `• Show tasks by category\n` +
        `• Show tasks by priority (e.g., "show high priority tasks")\n` +
        `• Show tasks by tags (e.g., "show tasks with tag work")\n` +
        `• Show upcoming due tasks\n\n` +
        `💰 **Finance Tracking**\n` +
        `• Finance summary\n` +
        `• Show my balance\n` +
        `• Category breakdown\n\n` +
        `➕ **Adding Items**\n` +
        `• Add new task/expense/bill with due date, priority, tags, recurrence\n\n` +
        `What would you like to do?`;
    }

    // Default response
    return `I'm here to help! Try asking:\n\n` +
      `• "Show my tasks"\n` +
      `• "Show high priority tasks"\n` +
      `• "Show tasks due this week"\n` +
      `• "Show tasks with tag work"\n` +
      `• "Finance summary"\n` +
      `• "Show pending tasks"\n` +
      `• "Tasks by category"\n\n` +
      `Or type "help" for more options.`;
  };

  // Send message
  const sendMessage = async (content: string) => {
    if (!currentRoomId || !session?.userId) return;

    // User message
    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date(),
      roomId: currentRoomId,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    // Get AI response
    const aiResponse = await processAIResponse(content);

    // AI message
    const aiMessage: Message = {
      id: `msg_${Date.now() + 1}`,
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date(),
      roomId: currentRoomId,
    };

    const finalMessages = [...updatedMessages, aiMessage];
    setMessages(finalMessages);

    // Save to localStorage
    localStorage.setItem(`messages_${currentRoomId}`, JSON.stringify(finalMessages));

    // Update room's last message
    const updatedRooms = rooms.map(room =>
      room.id === currentRoomId
        ? { ...room, lastMessage: content.substring(0, 50), timestamp: new Date() }
        : room
    );
    setRooms(updatedRooms);
    localStorage.setItem(`rooms_${session.userId}`, JSON.stringify(updatedRooms));

    // Dispatch event to refresh dashboard when tasks might have changed
    if (content.toLowerCase().includes('add') && (content.toLowerCase().includes('task') || content.toLowerCase().includes('expense') || content.toLowerCase().includes('bill'))) {
      window.dispatchEvent(new Event('refresh-dashboard-tasks'));
    }
  };

  // Add task
  const addTask = async (taskData: Partial<Task>) => {
    if (!session?.userId) return;

    const newTask: Task = {
      id: `task_${Date.now()}`,
      title: taskData.title || 'Untitled Task',
      description: taskData.description || '',
      category: taskData.category || 'Expense',
      amount: taskData.amount,
      status: taskData.status || 'pending',
      dueDate: taskData.dueDate,
      remindAt: taskData.remindAt,
      recurrencePattern: taskData.recurrencePattern || 'none',
      recurrenceParentId: taskData.recurrenceParentId,
      priority: taskData.priority || 'medium',
      tags: taskData.tags || [],
      createdAt: new Date(),
      updatedAt: new Date(),
      userId: session.userId,
    };

    const updatedTasks = [...tasks, newTask];
    setTasks(updatedTasks);
    localStorage.setItem(`tasks_${session.userId}`, JSON.stringify(updatedTasks));
    calculateFinanceSummary(updatedTasks);

    // Dispatch event to refresh dashboard when a task is added
    window.dispatchEvent(new Event('refresh-dashboard-tasks'));
  };

  // Update task
  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    if (!session?.userId) return;

    const updatedTasks = tasks.map(task =>
      task.id === taskId ? { ...task, ...updates, updatedAt: new Date() } : task
    );
    setTasks(updatedTasks);
    localStorage.setItem(`tasks_${session.userId}`, JSON.stringify(updatedTasks));
    calculateFinanceSummary(updatedTasks);

    // Dispatch event to refresh dashboard when a task is updated
    window.dispatchEvent(new Event('refresh-dashboard-tasks'));
  };

  // Delete task
  const deleteTask = async (taskId: string) => {
    if (!session?.userId) return;

    const updatedTasks = tasks.filter(task => task.id !== taskId);
    setTasks(updatedTasks);
    localStorage.setItem(`tasks_${session.userId}`, JSON.stringify(updatedTasks));
    calculateFinanceSummary(updatedTasks);

    // Dispatch event to refresh dashboard when a task is deleted
    window.dispatchEvent(new Event('refresh-dashboard-tasks'));
  };

  // Get tasks by status
  const getTasksByStatus = (status: 'pending' | 'completed') => {
    return tasks.filter(task => task.status === status);
  };

  // Get tasks by category
  const getTasksByCategory = (category: string) => {
    return tasks.filter(task => task.category === category);
  };

  const value: ChatKitContextType = {
    session,
    messages,
    rooms,
    currentRoomId,
    tasks,
    financeSummary,
    sendMessage,
    createNewChat,
    loadRoomMessages,
    addTask,
    updateTask,
    deleteTask,
    getTasksByStatus,
    getTasksByCategory,
    isPending,
  };

  return <ChatKitContext.Provider value={value}>{children}</ChatKitContext.Provider>;
};

export const useChatKit = () => {
  const context = useContext(ChatKitContext);
  if (!context) {
    throw new Error('useChatKit must be used within ChatKitProvider');
  }
  return context;
};