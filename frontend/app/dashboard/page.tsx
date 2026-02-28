'use client';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Mic } from 'lucide-react'; // Ensure this is imported at the top
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTheme } from '@/contexts/ThemeContext';
import { MessageCircle, Plus, CheckCircle2, Circle, Trash2, Edit, Eye, DollarSign, TrendingUp, PiggyBank, CreditCard, ShoppingCart, Home, Briefcase, GraduationCap, Heart, Coffee, LogOut, Menu, X, Send, Sparkles, Save, HelpCircle, Calendar, History, Repeat, Tag, AlertCircle, Info, Bell, BellOff, Sun, Moon, ExternalLink, Filter, Activity, Network, Box } from 'lucide-react';
import { playNotificationSound } from '@/utils/sounds';
import SearchBar from '@/components/SearchBar';
import TagFilter from '@/components/TagFilter';
import SortDropdown from '@/components/SortDropdown';

// Type declarations for speech recognition API
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

const FINANCE_CATEGORIES = {
  INCOME: { icon: TrendingUp, color: '#10b981', label: 'Income' },
  EXPENSE: { icon: ShoppingCart, color: '#ef4444', label: 'Expense' },
  SAVINGS: { icon: PiggyBank, color: '#3b82f6', label: 'Savings' },
  INVESTMENT: { icon: Briefcase, color: '#8b5cf6', label: 'Investment' },
  BILL: { icon: CreditCard, color: '#f59e0b', label: 'Bill' },
  DEBT: { icon: Home, color: '#ec4899', label: 'Debt' },
  EDUCATION: { icon: GraduationCap, color: '#06b6d4', label: 'Education' },
  HEALTH: { icon: Heart, color: '#f43f5e', label: 'Health' },
  ENTERTAINMENT: { icon: Coffee, color: '#a855f7', label: 'Entertainment' },
};

const PRIORITY_COLORS = {
  LOW: 'text-blue-400 border-blue-400/20 bg-blue-400/10',
  MEDIUM: 'text-yellow-400 border-yellow-400/20 bg-yellow-400/10',
  HIGH: 'text-orange-400 border-orange-400/20 bg-orange-400/10',
  URGENT: 'text-red-400 border-red-400/20 bg-red-400/10',
};

interface Task {
  id: number;
  title: string;
  description: string;
  category: keyof typeof FINANCE_CATEGORIES;
  amount?: number;
  completed: boolean;
  status: 'pending' | 'in_progress' | 'completed'; // Added status property
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  tags: string[];
  due_date?: string;
  remind_at?: string;
  recurrence_pattern: 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  created_at: string;
  updated_at: string;
}

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export default function DashboardPage() {
  const { theme, toggleTheme } = useTheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingTask, setEditingTask] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [dashboardTasks, setDashboardTasks] = useState<Task[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  // New state for Search, Filter, and Sort functionality
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    amount: '',
    priority: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
    tags: '',
    recurrence_pattern: 'NONE' as 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY',
    due_date: '',
    remind_at: ''
  });
  const [addForm, setAddForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
    category: 'EXPENSE' as keyof typeof FINANCE_CATEGORIES,
    amount: '',
    tags: [] as string[],
    due_date: '',
    remind_at: '',
    recurrence_pattern: 'NONE' as 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationHistory, setNotificationHistory] = useState<Notification[]>([]);

  interface Notification {
    id: number;
    message: string;
    type: 'info' | 'success' | 'urgent';
    timestamp?: string;
    task?: {
      id: number;
      title: string;
      category: keyof typeof FINANCE_CATEGORIES;
    };
  }

  const [alerts, setAlerts] = useState<Notification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Close notifications dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const notificationsElement = document.getElementById('notifications-dropdown');
      if (notificationsOpen && notificationsElement && !notificationsElement.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [notificationsOpen]);

  const triggerAlert = (message: string, type: 'info' | 'success' | 'urgent' = 'info') => {
    const id = Date.now();
    const notification = { id, message, type, timestamp: new Date().toISOString() };
    
    // Add to active alerts (will auto-remove after 5 seconds)
    setAlerts(prev => [...prev, notification]);
    
    // Add to notification history (persists)
    setNotificationHistory(prev => [notification, ...prev].slice(0, 50)); // Keep last 50 notifications
    
    // Play notification sound if enabled
    if (soundEnabled) {
      playNotificationSound(type);
    }
    
    setTimeout(() => {
      setAlerts(prev => prev.filter(alert => alert.id !== id));
    }, 5000); // 5 seconds baad alert gayab ho jayega
  };

  // Function to check for upcoming due dates and trigger notifications
  const checkUpcomingDueDates = (tasksToCheck: Task[]) => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfterTomorrow = new Date(now);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

    // Check for tasks due today
    const dueToday = tasksToCheck.filter(task =>
      task.due_date &&
      new Date(task.due_date).toDateString() === now.toDateString() &&
      !task.completed
    );
    // Check for tasks due tomorrow
    const dueTomorrow = tasksToCheck.filter(task =>
      task.due_date &&
      new Date(task.due_date).toDateString() === tomorrow.toDateString() &&
      !task.completed
    );
    // Check for tasks due in 2 days
    const dueInTwoDays = tasksToCheck.filter(task =>
      task.due_date &&
      new Date(task.due_date).toDateString() === dayAfterTomorrow.toDateString() &&
      !task.completed
    );

    // Trigger notifications for tasks due today (urgent)
    dueToday.forEach(task => {
      triggerAlert(`⚠️ Task "${task.title}" is due TODAY!`, 'urgent');
    });
    // Trigger notifications for tasks due tomorrow (info)
    dueTomorrow.forEach(task => {
      triggerAlert(`📅 Task "${task.title}" is due TOMORROW!`, 'info');
    });
    // Trigger notifications for tasks due in 2 days (info)
    dueInTwoDays.forEach(task => {
      triggerAlert(`📅 Task "${task.title}" is due in 2 days!`, 'info');
    });
    // Also check for overdue tasks
    const overdueTasks = tasksToCheck.filter(task =>
      task.due_date &&
      new Date(task.due_date).setHours(0,0,0,0) < new Date(now).setHours(0,0,0,0) &&
      !task.completed
    );
    overdueTasks.forEach(task => {
      triggerAlert(`🔴 Task "${task.title}" is OVERDUE!`, 'urgent');
    });
  };

  // Enhanced notification function for advanced features
  const triggerAdvancedNotification = (message: string, type: 'info' | 'success' | 'urgent' = 'info', task?: Task) => {
    const id = Date.now();
    // Create enhanced notification with additional context for advanced features
    const notification = {
      id,
      message,
      type,
      timestamp: new Date().toISOString(),
      ...(task && {
        task: {
          id: task.id,
          title: task.title,
          category: task.category
        }
      })
    };
    setAlerts(prev => [...prev, notification]);
    // Auto-remove after 10 seconds for advanced notifications since they might be more important
    setTimeout(() => {
      setAlerts(prev => prev.filter(alert => alert.id !== id));
    }, 10000);
  };

  const tasksRef = useRef(tasks);
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  // Check for upcoming due dates when tasks change
  useEffect(() => {
    if (tasks.length > 0) {
      // Clear any existing due date notifications to prevent duplicates
      setAlerts(prev => prev.filter(alert =>
        !alert.message.includes('is due') &&
        !alert.message.includes('is OVERDUE')
      ));
      // Add a small delay to allow UI to update before checking
      setTimeout(() => {
        checkUpcomingDueDates(tasks);
      }, 100);
    }
  }, [tasks]);

  useEffect(() => {
    setTasks([]);
    setDashboardTasks([]);
  }, []);

  const stats = {
    total: tasks.filter(t => selectedCategory === 'all' || selectedCategory === '' || t.category === selectedCategory).length,
    pending: tasks.filter(t => !t.completed && (selectedCategory === 'all' || selectedCategory === '' || t.category === selectedCategory)).length,
    completed: tasks.filter(t => t.completed && (selectedCategory === 'all' || selectedCategory === '' || t.category === selectedCategory)).length,
  };

  // Calculate upcoming due dates stats (use stable timestamps to avoid mutating Date objects)
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()); // Start of today
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1); // Start of tomorrow
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7); // Next week

  const todayTs = new Date(today).setHours(0, 0, 0, 0);
  const tomorrowTs = new Date(tomorrow).setHours(0, 0, 0, 0);
  const nextWeekTs = new Date(nextWeek).setHours(0, 0, 0, 0);

  const upcomingDueDates = {
    overdue: tasks.filter(t =>
      t.due_date &&
      new Date(t.due_date).setHours(0,0,0,0) < todayTs &&
      !t.completed &&
      (selectedCategory === 'all' || selectedCategory === '' || t.category === selectedCategory)
    ).length,
    today: tasks.filter(t =>
      t.due_date &&
      new Date(t.due_date).setHours(0,0,0,0) === todayTs &&
      !t.completed &&
      (selectedCategory === 'all' || selectedCategory === '' || t.category === selectedCategory)
    ).length,
    tomorrow: tasks.filter(t =>
      t.due_date &&
      new Date(t.due_date).setHours(0,0,0,0) === tomorrowTs &&
      !t.completed &&
      (selectedCategory === 'all' || selectedCategory === '' || t.category === selectedCategory)
    ).length,
    nextWeek: tasks.filter(t =>
      t.due_date &&
      new Date(t.due_date).setHours(0,0,0,0) > tomorrowTs &&
      new Date(t.due_date).setHours(0,0,0,0) <= nextWeekTs &&
      !t.completed &&
      (selectedCategory === 'all' || selectedCategory === '' || t.category === selectedCategory)
    ).length,
  };

  const handleToggleComplete = (taskId: number) => {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      const isNowCompleted = !task.completed;
      if (isNowCompleted) triggerAlert(`Task "${task.title}" completed!`, 'success');
      addAssistantMessage(`Task "${task.title}" updated successfully! ✅`);
    }
    setTasks(prev => prev.map(task =>
      task.id === taskId
        ? {
            ...task,
            completed: !task.completed,
            status: !task.completed ? 'completed' : 'pending', // Update status when completing/pending
            updated_at: new Date().toISOString()
          }
        : task
    ));
    setDashboardTasks(prev => prev.map(task =>
      task.id === taskId
        ? {
            ...task,
            completed: !task.completed,
            status: !task.completed ? 'completed' : 'pending', // Update status when completing/pending
            updated_at: new Date().toISOString()
          }
        : task
    ));
  };

  const handleDeleteTask = (taskId: number) => {
    const task = tasks.find(t => t.id === taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
    setDashboardTasks(prev => prev.filter(t => t.id !== taskId));
    if (task) {
      triggerAlert(`Task "${task.title}" deleted!`, 'urgent');
      addAssistantMessage(`Task "${task.title}" deleted! 🗑️`);
    }
  };

  const handleStartEdit = (task: Task) => {
    setEditingTask(task.id);
    setEditForm({
      title: task.title,
      description: task.description,
      amount: task.amount?.toString() || '',
      priority: task.priority,
      tags: task.tags.join(', '),
      recurrence_pattern: task.recurrence_pattern,
      due_date: task.due_date || '',
      remind_at: task.remind_at || ''
    });
  };

  const handleSaveEdit = (taskId: number) => {
    setTasks(prev => prev.map(task =>
      task.id === taskId
        ? {
            ...task,
            title: editForm.title,
            description: editForm.description,
            amount: parseFloat(editForm.amount) || undefined,
            status: task.status, // Preserve existing status
            priority: editForm.priority,
            tags: editForm.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
            recurrence_pattern: editForm.recurrence_pattern,
            due_date: editForm.due_date || undefined,
            remind_at: editForm.remind_at || undefined,
            updated_at: new Date().toISOString()
          }
        : task
    ));
    setDashboardTasks(prev => prev.map(task =>
      task.id === taskId
        ? {
            ...task,
            title: editForm.title,
            description: editForm.description,
            amount: parseFloat(editForm.amount) || undefined,
            status: task.status, // Preserve existing status
            priority: editForm.priority,
            tags: editForm.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
            recurrence_pattern: editForm.recurrence_pattern,
            due_date: editForm.due_date || undefined,
            remind_at: editForm.remind_at || undefined,
            updated_at: new Date().toISOString()
          }
        : task
    ));
    setEditingTask(null);
    const updatedTask = tasks.find(t => t.id === taskId);
    if (updatedTask) {
      triggerAlert(`Task "${updatedTask.title}" updated successfully!`, 'info');
    }
    addAssistantMessage("Task updated successfully! ✏️");
  };

  const handleHelpButton = () => {
    const totalTasks = tasks.length;
    const pendingTasks = tasks.filter(t => !t.completed).length;
    let helpMessage = "🆘 **Quick Help Guide** 🆘\n\n";
    if (totalTasks === 0) {
      helpMessage += "📝 **Getting Started:**\n• 'Add task for electricity bill'\n• 'Add task for picnic'\n\n";
    } else if (pendingTasks > 0) {
      helpMessage += `⏳ **You have ${pendingTasks} pending tasks**\n\n`;
    }
    helpMessage += "🤖 **How to Use Commands:**\n\n";
    helpMessage += "📌 **Add Tasks:**\n• 'Add task for picnic'\n• 'Add 5000 Dubai hotel' (with amount)\n\n";
    helpMessage += "✅ **Complete Tasks:**\n• 'Complete picnic'\n• 'Complete flower'\n\n";
    helpMessage += "🗑️ **Delete Tasks:**\n• 'Cancel picnic'\n• 'Delete flower'\n\n";
    helpMessage += "⏳ **Mark as Pending:**\n• 'Mark picnic as pending'\n• 'Pending flower'\n\n";
    helpMessage += "📋 **View Tasks:**\n• 'Show my tasks'\n• 'Pending tasks'\n• 'Completed tasks'\n• 'Last 30 days history'\n";
    addAssistantMessage(helpMessage);
  };

  const getLast30DaysTasks = () => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return tasks.filter(task => new Date(task.created_at) >= thirtyDaysAgo);
  };

  const findTaskByName = (taskName: string, currentTasks: Task[]) => {
    const lowerTaskName = taskName.toLowerCase().trim();
    // First try exact match
    let found = currentTasks.find(t => t.title.toLowerCase() === lowerTaskName);
    if (found) return found;
    // Then try partial match with any word
    found = currentTasks.find(t => {
      const taskTitle = t.title.toLowerCase();
      const words = lowerTaskName.split(' ');
      return words.some(word => word.length > 2 && taskTitle.includes(word));
    });
    if (found) return found;
    // Finally try if task title contains the search term
    return currentTasks.find(t => t.title.toLowerCase().includes(lowerTaskName));
  };

  const detectCategory = (text: string): keyof typeof FINANCE_CATEGORIES => {
    const lowerText = text.toLowerCase();
    if (lowerText.includes('salary') || lowerText.includes('income') || lowerText.includes('earning')) return 'INCOME';
    if (lowerText.includes('save') || lowerText.includes('saving')) return 'SAVINGS';
    if (lowerText.includes('invest') || lowerText.includes('stock') || lowerText.includes('mutual')) return 'INVESTMENT';
    if (lowerText.includes('bill') || lowerText.includes('electricity') || lowerText.includes('water') || lowerText.includes('gas')) return 'BILL';
    if (lowerText.includes('loan') || lowerText.includes('debt') || lowerText.includes('emi')) return 'DEBT';
    if (lowerText.includes('school') || lowerText.includes('education') || lowerText.includes('course') || lowerText.includes('study')) return 'EDUCATION';
    if (lowerText.includes('health') || lowerText.includes('medical') || lowerText.includes('doctor') || lowerText.includes('hospital')) return 'HEALTH';
    if (lowerText.includes('entertainment') || lowerText.includes('movie') || lowerText.includes('game') || lowerText.includes('fun') || lowerText.includes('picnic') || lowerText.includes('party')) return 'ENTERTAINMENT';
    return 'EXPENSE';
  };

  const extractAmountAndTask = (query: string): { amount: number | undefined, taskName: string } => {
    // Match patterns like "add 5000 Dubai hotel" or "amount 443232 Dubai hotel"
    const amountMatch = query.match(/(\d+(?:,\d{3})*(?:\.\d{2})?)\s+(.+)/);
    if (amountMatch) {
      const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      let taskName = amountMatch[2].trim();
      // Remove common keywords
      taskName = taskName.replace(/\b(add|task|for|amount|the|a|an)\b/gi, '').trim();
      return { amount, taskName };
    }
    return { amount: undefined, taskName: query };
  };

  const extractTaskName = (query: string, keywords: string[]): string => {
    let extracted = query;
    // Remove common keywords
    keywords.forEach(keyword => {
      extracted = extracted.replace(new RegExp(`\\b${keyword}\\b`, 'gi'), '');
    });
    // Remove extra words
    extracted = extracted.replace(/\b(task|the|a|an|for|to|my)\b/gi, '');
    // Clean up
    extracted = extracted.trim();
    return extracted;
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;
    const userQuery = inputMessage.toLowerCase().trim();
    const currentTasks = tasksRef.current;

    const userMsg: Message = {
      id: Date.now(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    setTimeout(() => {
      let aiResponse = "";
      let tasksToDisplay: Task[] = [];

      if (userQuery.includes("urgent") || userQuery.includes("high priority")) {
        const highTasks = currentTasks.filter(t => t.priority === 'HIGH' || t.priority === 'URGENT');
        aiResponse = highTasks.length > 0
          ? `Urgent items found: ${highTasks.map(t => t.title).join(', ')}`
          : "No high priority tasks found.";
      } else if (userQuery.includes("recurring") || userQuery.includes("repeat")) {
        const recTasks = currentTasks.filter(t => t.recurrence_pattern !== 'NONE');
        aiResponse = `You have ${recTasks.length} recurring tasks active.`;
      } else {
        aiResponse = "Monitoring your Kafka events for due dates and reminders. 🤖";
      }

      // ADD TASK WITH AMOUNT LOGIC (e.g., "add 5000 Dubai hotel" or "amount 443232 Dubai hotel")
      if ((userQuery.includes("add") || userQuery.includes("amount")) && /\d+/.test(userQuery)) {
        const queryWithoutKeywords = userQuery.replace(/\b(add|amount|task|for)\b/gi, '').trim();
        const { amount, taskName } = extractAmountAndTask(queryWithoutKeywords);
        if (taskName && taskName.length > 0) {
          const category = detectCategory(taskName);
          const newTask: Task = {
            id: Date.now(),
            title: taskName.charAt(0).toUpperCase() + taskName.slice(1),
            description: `Task created via chatbot`,
            category: category,
            amount: amount,
            completed: false,
            status: 'pending', // Set default status to pending
            priority: 'MEDIUM',
            tags: [],
            recurrence_pattern: 'NONE',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          setTasks(prev => [...prev, newTask]);
          triggerAlert(`Task "${newTask.title}" added successfully!`, 'info');
          if (amount) {
            aiResponse = `✅ Task "${newTask.title}" with amount $${amount.toLocaleString()} has been successfully added to your ${FINANCE_CATEGORIES[category].label} category! 🎉`;
          } else {
            aiResponse = `✅ Task "${newTask.title}" has been successfully added to your ${FINANCE_CATEGORIES[category].label} category! 🎉`;
          }
        } else {
          aiResponse = "Please specify the task name.\n\nExample:\n• 'Add 5000 Dubai hotel'\n• 'Add task for picnic'";
        }
      }
      // ADD TASK WITHOUT AMOUNT LOGIC
      else if (userQuery.includes("add") && userQuery.includes("task")) {
        const taskName = extractTaskName(userQuery, ["add", "create", "new", "task", "for"]);
        if (taskName && taskName.length > 0) {
          const category = detectCategory(taskName);
          const newTask: Task = {
            id: Date.now(),
            title: taskName.charAt(0).toUpperCase() + taskName.slice(1),
            description: `Task created via chatbot`,
            category: category,
            completed: false,
            status: 'pending', // Set default status to pending
            priority: 'MEDIUM',
            tags: [],
            recurrence_pattern: 'NONE',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          setTasks(prev => [...prev, newTask]);
          triggerAlert(`Task "${newTask.title}" added successfully!`, 'info');
          aiResponse = `✅ Task "${newTask.title}" has been successfully added to your ${FINANCE_CATEGORIES[category].label} category! 🎉`;
        } else {
          aiResponse = "Please specify the task name.\n\nExample:\n• 'Add task for picnic'\n• 'Add 5000 Dubai hotel'";
        }
      }
      // COMPLETE TASK LOGIC
      else if ((userQuery.includes("complete") || userQuery.includes("finish") || userQuery.includes("done")) && !userQuery.includes("show")) {
        const taskName = extractTaskName(userQuery, ["complete", "finish", "done", "mark", "as"]);
        if (taskName && taskName.length > 0) {
          const foundTask = findTaskByName(taskName, currentTasks);
          if (foundTask) {
            setTasks(prev => prev.map(task =>
              task.id === foundTask.id
                ? { ...task, completed: true, status: 'completed', updated_at: new Date().toISOString() }
                : task
            ));
            triggerAlert(`Task "${foundTask.title}" completed!`, 'success');
            aiResponse = `✅ Great! Task "${foundTask.title}" has been marked as completed! 🎊`;
          } else {
            aiResponse = `❌ Sorry, I couldn't find any task matching "${taskName}".\n\nYour current tasks:\n${currentTasks.map(t => `• ${t.title}`).join('\n') || '(No tasks yet)'}`;
          }
        } else {
          aiResponse = "Please specify which task to complete.\n\nExample:\n• 'Complete picnic'\n• 'Complete flower'";
        }
      }
      // DELETE/CANCEL TASK LOGIC
      else if (userQuery.includes("cancel") || userQuery.includes("delete") || userQuery.includes("remove")) {
        const taskName = extractTaskName(userQuery, ["cancel", "delete", "remove"]);
        if (taskName && taskName.length > 0) {
          const foundTask = findTaskByName(taskName, currentTasks);
          if (foundTask) {
            setTasks(prev => prev.filter(t => t.id !== foundTask.id));
            triggerAlert(`Task "${foundTask.title}" deleted!`, 'urgent');
            aiResponse = `🗑️ Task "${foundTask.title}" has been successfully deleted!`;
          } else {
            aiResponse = `❌ Sorry, I couldn't find any task matching "${taskName}".\n\nYour current tasks:\n${currentTasks.map(t => `• ${t.title}`).join('\n') || '(No tasks yet)'}`;
          }
        } else {
          aiResponse = "Please specify which task to delete.\n\nExample:\n• 'Cancel picnic'\n• 'Delete flower'";
        }
      }
      // MARK AS PENDING LOGIC
      else if (userQuery.includes("pending") && (userQuery.includes("mark") || userQuery.includes("set") || !userQuery.includes("show"))) {
        const taskName = extractTaskName(userQuery, ["mark", "set", "pending", "as", "to"]);
        if (taskName && taskName.length > 0) {
          const foundTask = findTaskByName(taskName, currentTasks);
          if (foundTask) {
            setTasks(prev => prev.map(task =>
              task.id === foundTask.id
                ? { ...task, completed: false, status: 'pending', updated_at: new Date().toISOString() }
                : task
            ));
            triggerAlert(`Task "${foundTask.title}" marked as pending!`, 'info');
            aiResponse = `⏳ Task "${foundTask.title}" has been marked as pending!`;
          } else {
            aiResponse = `❌ Sorry, I couldn't find any task matching "${taskName}".\n\nYour current tasks:\n${currentTasks.map(t => `• ${t.title}`).join('\n') || '(No tasks yet)'}`;
          }
        } else {
          aiResponse = "Please specify which task to mark as pending.\n\nExample:\n• 'Mark picnic as pending'\n• 'Pending flower'";
        }
      }
      // LAST 30 DAYS HISTORY
      else if (userQuery.includes("last 30 days") || userQuery.includes("history") || userQuery.includes("recent tasks")) {
        const last30DaysTasks = getLast30DaysTasks();
        tasksToDisplay = last30DaysTasks;
        if (last30DaysTasks.length === 0) {
          aiResponse = "📅 **Last 30 Days History:**\n\nKoi bhi tasks nahi hain pichle 30 dinon mein.";
        } else {
          const list = last30DaysTasks.map((t, i) => `${i+1}. ${t.title} - ${t.completed ? '✅' : '⏳'} (${FINANCE_CATEGORIES[t.category].label})${t.amount ? ` - $${t.amount.toLocaleString()}` : ''}`).join('\n');
          aiResponse = `📅 **Last 30 Days History (${last30DaysTasks.length} tasks):**\n\n${list}`;
        }
      }
      // SHOW COMPLETED TASKS
      else if (userQuery.includes("show completed") || userQuery.includes("completed tasks") || (userQuery.includes("finish") && userQuery.includes("tasks")) || (userQuery.includes("done") && userQuery.includes("tasks"))) {
        const completedList = currentTasks.filter(t => t.completed);
        tasksToDisplay = completedList;
        if (completedList.length === 0) {
          aiResponse = "Aapka abhi tak koi bhi task complete nahi hua hai. ⏳";
        } else {
          const list = completedList.map((t, i) => `${i+1}. ${t.title}${t.amount ? ` - $${t.amount.toLocaleString()}` : ''}`).join('\n');
          aiResponse = `✅ **Aapke Completed Tasks:**\n\n${list}\n\nShabash! Aapne ${completedList.length} kaam mukammal kar liye hain.`;
        }
      }
      // SHOW ALL TASKS
      else if (userQuery.includes("show my tasks") || userQuery.includes("all tasks") || userQuery.includes("my tasks")) {
        tasksToDisplay = currentTasks;
        if (currentTasks.length === 0) {
          aiResponse = "Aapki list mein abhi koi tasks nahi hain.";
        } else {
          const taskList = currentTasks.map((t, i) => `${i+1}. ${t.title} - ${t.completed ? '✅' : '⏳'}${t.amount ? ` - $${t.amount.toLocaleString()}` : ''}`).join('\n');
          aiResponse = `📋 **Aapke Sabhi Tasks:**\n${taskList}`;
        }
      }
      // SHOW PENDING TASKS
      else if (userQuery.includes("pending tasks") || userQuery.includes("incomplete tasks") || (userQuery.includes("show") && userQuery.includes("pending"))) {
        const pendingList = currentTasks.filter(t => !t.completed);
        tasksToDisplay = pendingList;
        if (pendingList.length === 0) {
          aiResponse = "🎉 Aapka koi bhi task pending nahi hai.";
        } else {
          const list = pendingList.map((t, i) => `${i+1}. ${t.title}${t.amount ? ` - $${t.amount.toLocaleString()}` : ''}`).join('\n');
          aiResponse = `⏳ **Pending Tasks:**\n${list}`;
        }
      }
      // DASHBOARD STATUS
      else if (userQuery.includes("dashboard status") || userQuery.includes("stats")) {
        aiResponse = `📊 **Overview:** Total: ${currentTasks.length}, Completed: ${currentTasks.filter(t=>t.completed).length}`;
      }
      // ALL CATEGORIES
      else if (userQuery.includes("all categories") || userQuery.includes("categories")) {
        const categoryCounts: Record<string, number> = {};
        currentTasks.forEach(task => {
          categoryCounts[task.category] = (categoryCounts[task.category] || 0) + 1;
        });
        const categoryList = Object.entries(categoryCounts)
          .map(([cat, count]) => `• ${FINANCE_CATEGORIES[cat as keyof typeof FINANCE_CATEGORIES].label}: ${count} tasks`)
          .join('\n');
        aiResponse = categoryList
          ? `📂 **Categories Breakdown:**\n\n${categoryList}`
          : "Abhi koi tasks nahi hain categories mein.";
      }
      // FINANCE SUMMARY
      else if (userQuery.includes("finance summary") || userQuery.includes("financial summary")) {
        const income = currentTasks.filter(t => t.category === 'INCOME' && t.amount).reduce((sum, t) => sum + (t.amount || 0), 0);
        const expense = currentTasks.filter(t => t.category === 'EXPENSE' && t.amount).reduce((sum, t) => sum + (t.amount || 0), 0);
        const savings = currentTasks.filter(t => t.category === 'SAVINGS' && t.amount).reduce((sum, t) => sum + (t.amount || 0), 0);
        const bills = currentTasks.filter(t => t.category === 'BILL' && t.amount).reduce((sum, t) => sum + (t.amount || 0), 0);
        const totalExpenditure = expense + bills;
        aiResponse = `💰 **Finance Summary:**\n\n• Income: $${income.toLocaleString()}\n• Expenses: $${expense.toLocaleString()}\n• Bills: $${bills.toLocaleString()}\n• Savings: $${savings.toLocaleString()}\n• Total Expenditure: $${totalExpenditure.toLocaleString()}\n• Net Balance: $${(income - totalExpenditure).toLocaleString()}`;
      }
      // HELP COMMAND
      else if (userQuery.includes("help")) {
        // Yahan bot default help response deta hai ya phir 
        // upar wala handleHelpButton function call kiya ja sakta hai
        aiResponse = "I understand you want to manage your tasks! Here are some examples:\n\n" +
                     "📌 **Add:** 'Add task for picnic' or 'Add 5000 Dubai hotel'\n" +
                     "✅ **Complete:** 'Complete picnic'\n" +
                     "🗑️ **Delete:** 'Cancel flower'\n" +
                     "⏳ **Pending:** 'Mark picnic as pending'\n" +
                     "📋 **View:** 'Show my tasks'\n" +
                     "💰 **Finance:** 'Finance summary'\n" +
                     "❓ **Help:** Type 'help'";
      }
      // DEFAULT RESPONSE
      else {
        aiResponse = "I understand you want to manage your tasks! Here are some examples:\n\n📌 **Add:** 'Add task for picnic' or 'Add 5000 Dubai hotel'\n✅ **Complete:** 'Complete picnic'\n🗑️ **Delete:** 'Cancel flower'\n⏳ **Pending:** 'Mark picnic as pending'\n📋 **View:** 'Show my tasks'\n💰 **Finance:** 'Finance summary'\n❓ **Help:** Type 'help'";
      }

      addAssistantMessage(aiResponse);

      // Only set dashboard tasks if we have specific tasks to display from chat commands
      if (tasksToDisplay.length > 0) {
        setDashboardTasks(tasksToDisplay);
        setShowHistory(true); // Indicate that we're showing history view
      } else {
        // If no specific tasks to display, clear dashboard tasks to show filtered results
        setDashboardTasks([]);
        setShowHistory(false);
      }

      setLoading(false);
    }, 800);
  };

  const handleAddTask = () => {
    const newTask: Task = {
      id: Date.now(),
      title: addForm.title,
      description: addForm.description,
      category: addForm.category,
      amount: addForm.amount ? parseFloat(addForm.amount) : undefined,
      completed: false,
      status: 'pending', // Set default status to pending
      priority: addForm.priority,
      tags: addForm.tags,
      due_date: addForm.due_date || undefined,
      remind_at: addForm.remind_at || undefined,
      recurrence_pattern: addForm.recurrence_pattern,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setTasks(prev => [...prev, newTask]);
    setShowAddModal(false);
    setAddForm({
      title: '',
      description: '',
      category: 'EXPENSE',
      amount: '',
      priority: 'MEDIUM',
      tags: [],
      due_date: '',
      remind_at: '',
      recurrence_pattern: 'NONE'
    });
    triggerAlert(`Task "${newTask.title}" added successfully!`, 'info');
    addAssistantMessage(`Advanced Task "${newTask.title}" initialized with ${newTask.priority} priority! 🎯`);
  };

  // State to track network errors and disable speech recognition if needed
  const [isSpeechRecognitionDisabled, setIsSpeechRecognitionDisabled] = useState(false);
  const networkErrorCount = useRef(0);
  const lastNetworkErrorTime = useRef(0);

  const handleVoiceAction = () => {
    // Check if speech recognition has been temporarily disabled due to network errors
    if (isSpeechRecognitionDisabled) {
      addAssistantMessage("Voice recognition has been temporarily disabled due to network issues. Please try again later.");
      return;
    }

    // Define types for speech recognition
    type SpeechRecognition = {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      start: () => void;
      stop: () => void;
      abort: () => void;
      onresult: (event: any) => void;
      onerror: (event: any) => void;
      onend: () => void;
    };

    // Check if browser supports speech recognition
    const win = window as any;
    const SpeechRecognition = win.webkitSpeechRecognition || win.SpeechRecognition;

    if (!SpeechRecognition) {
      // Fallback if speech recognition is not supported
      addAssistantMessage("Voice recognition is not supported in your browser. Please use text input instead.");
      return;
    }

    const recognition: SpeechRecognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    // Set recording state to true
    setIsRecording(true);

    // Add a timeout to handle network issues
    const networkTimeout = setTimeout(() => {
      recognition.abort(); // Stop recognition if it takes too long
      setIsRecording(false);
      addAssistantMessage("Voice recognition timed out. Please check your internet connection and try again.");
    }, 10000); // 10 second timeout

    recognition.onresult = (event: any) => {
      clearTimeout(networkTimeout); // Clear timeout on successful result
      // Reset network error count on successful recognition
      networkErrorCount.current = 0;
      setIsSpeechRecognitionDisabled(false);
      
      const transcript = event.results[0][0].transcript;
      setInputMessage(transcript);

      // Reset showHistory flag when executing voice commands that don't show history
      if (!transcript.toLowerCase().includes("last 30 days history") &&
          !transcript.toLowerCase().includes("history")) {
        setShowHistory(false);
      }

      // Process the voice command after a short delay
      setTimeout(() => {
        handleSendMessage();
      }, 100);
    };

    recognition.onerror = (event: any) => {
      clearTimeout(networkTimeout); // Clear timeout on error
      
      // Console par error sirf development ke liye dikhayen
      console.warn('Speech recognition status:', event.error);
      
      let errorMessage = '';
      
      switch (event.error) {
        case 'no-speech':
          // Isay assistant message mein dikhane ki zaroorat nahi, sirf UI notification kafi hai
          setIsRecording(false);
          triggerAlert("Koi awaaz detect nahi hui. Dobara koshish karen.", "info");
          return; // Function yahan stop kar den
        
        case 'aborted':
          // Agar user ne khud stop kiya ya manual abort hua
          console.log('Voice action aborted.');
          setIsRecording(false);
          return;
          
        case 'audio-capture':
          errorMessage = 'No microphone was found or access was denied.';
          break;
          
        case 'not-allowed':
          errorMessage = 'Microphone access blocked hai. Browser settings check karen.';
          break;
          
        case 'network':
          // Track network errors to temporarily disable speech recognition if they occur too frequently
          const now = Date.now();
          if (now - lastNetworkErrorTime.current < 30000) { // 30 seconds
            networkErrorCount.current++;
          } else {
            networkErrorCount.current = 1; // Reset counter if last error was more than 30 seconds ago
          }
          
          lastNetworkErrorTime.current = now;
          
          // If we have 3 or more network errors in 30 seconds, temporarily disable speech recognition
          if (networkErrorCount.current >= 3) {
            setIsSpeechRecognitionDisabled(true);
            errorMessage = 'Voice recognition has been temporarily disabled due to repeated network issues. Please try again later.';
          } else {
            errorMessage = 'Internet ka masla hai. Voice command sahi se kaam nahi kar rahi.';
          }
          break;
          
        default:
          errorMessage = "Voice recognition mein masla aa raha hai.";
      }
      
      if (errorMessage) {
        addAssistantMessage(errorMessage);
        triggerAlert(errorMessage, "urgent");
      }
    };

    recognition.onend = () => {
      clearTimeout(networkTimeout); // Clear timeout when recognition ends
      setIsRecording(false);
    };

    try {
      recognition.start();
    } catch (error) {
      clearTimeout(networkTimeout); // Clear timeout on error
      setIsRecording(false);
      console.error('Error starting speech recognition:', error);
      addAssistantMessage("Failed to start voice recognition. Please check your microphone permissions and try again.");
    }
  };

  const addAssistantMessage = (content: string) => {
    setMessages(prev => [...prev, {
      id: Date.now() + 1,
      role: 'assistant',
      content,
      timestamp: new Date().toISOString()
    }]);
  };

  // Function to reset speech recognition state after a period of time
  useEffect(() => {
    if (isSpeechRecognitionDisabled) {
      const timer = setTimeout(() => {
        // Reset the error count and re-enable speech recognition after 2 minutes
        networkErrorCount.current = 0;
        setIsSpeechRecognitionDisabled(false);
        addAssistantMessage("Voice recognition has been re-enabled. You can try using voice commands again.");
      }, 120000); // 2 minutes

      // Cleanup function
      return () => clearTimeout(timer);
    }
  }, [isSpeechRecognitionDisabled]);

  const handleQuickCommand = (command: string) => {
    setInputMessage(command);
    // Reset showHistory flag when executing quick commands that don't show history
    if (!command.includes("last 30 days history") && !command.includes("history")) {
      setShowHistory(false);
    }
    // Small delay to ensure input state is applied before sending
    setTimeout(() => {
      handleSendMessage();
    }, 50);
  };

  // Priority order mapping for sorting
  const priorityOrder: Record<string, number> = {
    'URGENT': 4,
    'HIGH': 3,
    'MEDIUM': 2,
    'LOW': 1,
  };

  // Enhanced filtered and sorted tasks logic
  const filteredTasks = tasks.filter(task => {
    // Status filter (All/Pending/Completed)
    const statusMatch = filter === 'all' || (filter === 'pending' && !task.completed) || (filter === 'completed' && task.completed);
    
    // Category filter
    const categoryMatch = selectedCategory === 'all' || selectedCategory === '' || task.category === selectedCategory;
    
    // Search filter (search in title and description)
    const searchLower = searchQuery.toLowerCase();
    const searchMatch = !searchQuery || 
      task.title.toLowerCase().includes(searchLower) || 
      task.description.toLowerCase().includes(searchLower);
    
    // Tag filter
    const tagMatch = !selectedTag || task.tags.some(tag => tag.toLowerCase() === selectedTag.toLowerCase());
    
    return statusMatch && categoryMatch && searchMatch && tagMatch;
  }).sort((a, b) => {
    // Sorting logic
    let comparison = 0;
    
    switch (sortBy) {
      case 'created_at':
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        break;
      case 'priority':
        comparison = (priorityOrder[a.priority] || 0) - (priorityOrder[b.priority] || 0);
        break;
      case 'due_date':
        // Handle null/undefined due dates (put them at the end)
        if (!a.due_date && !b.due_date) {
          comparison = 0;
        } else if (!a.due_date) {
          comparison = 1;
        } else if (!b.due_date) {
          comparison = -1;
        } else {
          comparison = new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
        }
        break;
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      default:
        comparison = 0;
    }
    
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const displayTasks = (dashboardTasks.length > 0 && showHistory) ? dashboardTasks : filteredTasks;

  // System status for Dapr, Kafka, Minikube, Docker, Kubernetes
  const systemStatus = {
    dapr: { status: 'running', port: 3500, version: '1.13.2' },
    kafka: { status: 'running', port: 9092, version: '3.6.0' },
    minikube: { status: 'running', version: 'v1.32.0' },
    docker: { status: 'running', version: '24.0.5' },
    kubernetes: { status: 'running', version: 'v1.28.3' },
    backend: { status: 'running', port: 8001 },
    frontend: { status: 'running', port: 3000 },
    postgres: { status: 'running', port: 5432 }
  };

  return (
    <div className={`min-h-screen flex flex-col ${theme === 'dark' ? 'bg-[#0a0a0a] text-white' : 'bg-gray-50 text-gray-900'}`}>

      {/* SYSTEM STATUS HEADER */}
      <header className={`sticky top-0 z-50 flex flex-col border-b ${theme === 'dark' ? 'bg-[#111111] border-amber-500/20' : 'bg-white border-amber-300/40'} shadow-sm`}>
        {/* System Status Bar */}
        <div className="flex items-center justify-between px-4 py-2 text-xs">
          <div className="flex items-center gap-4 overflow-x-auto">
            {Object.entries(systemStatus).map(([service, info]) => (
              <div key={service} className="flex items-center gap-1">
                <div className={`w-2 h-2 rounded-full ${info.status === 'running' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className={`${theme === 'dark' ? 'text-white/70' : 'text-gray-600'}`}>
                  {service.toUpperCase()}: {info.status} {(info as any).port && `(${(info as any).port})`}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-1 rounded-full text-xs ${theme === 'dark' ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
              TODO: Advanced Cloud Deployment
            </span>
          </div>
        </div>

        {/* Main Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-400 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-black" />
            </div>
            <span className={`font-black text-lg tracking-tight ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>FinanceTodoBot</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-amber-400 hover:bg-amber-300 font-bold rounded-xl text-xs sm:text-sm text-black">
              <Plus className="w-4 h-4 mr-1" /> Add Task
            </Button>
            <Button
              onClick={() => setShowChat(!showChat)}
              className="bg-amber-400 hover:bg-amber-300 text-black font-bold rounded-xl transition-all text-xs sm:text-sm">
              <MessageCircle className="w-4 h-4 mr-1" />
              {showChat ? 'Close Chat' : 'AI ChatBot'}
            </Button>

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-full transition-all ${theme === 'dark' ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-400' : 'bg-amber-100 hover:bg-amber-200 text-amber-600'}`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notification Bell Icon */}
            <div className="relative" id="notifications-dropdown">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className={`p-2 rounded-full transition-all ${theme === 'dark' ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-400' : 'bg-amber-100 hover:bg-amber-200 text-amber-600'}`}
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {alerts.length}
                  </span>
                )}
              </button>

              {/* Sound Toggle Button */}
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-2 rounded-full transition-all ml-2 ${
                  soundEnabled 
                    ? theme === 'dark' 
                      ? 'bg-green-500/20 hover:bg-green-500/30 text-green-400' 
                      : 'bg-green-100 hover:bg-green-200 text-green-600'
                    : theme === 'dark'
                      ? 'bg-gray-500/20 hover:bg-gray-500/30 text-gray-400'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-400'
                }`}
                title={soundEnabled ? "Sound notifications enabled" : "Sound notifications disabled"}
              >
                {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              </button>

              {/* Notification Dropdown */}
              {notificationsOpen && (
                <div className={`absolute right-0 top-10 w-80 rounded-2xl shadow-2xl border z-50 overflow-hidden ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
                  <div className={`flex items-center justify-between px-4 py-3 border-b ${theme === 'dark' ? 'border-amber-500/20' : 'border-amber-100'}`}>
                    <span className={`font-bold text-sm ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Notifications</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setNotificationHistory([])}
                        className={`text-xs px-2 py-1 rounded ${theme === 'dark' ? 'bg-red-500/20 hover:bg-red-500/30 text-red-300' : 'bg-red-100 hover:bg-red-200 text-red-700'}`}
                        title="Clear notification history"
                      >
                        Clear History
                      </button>
                      <button
                        onClick={() => setAlerts([])}
                        className={`text-xs px-2 py-1 rounded ${theme === 'dark' ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300' : 'bg-amber-100 hover:bg-amber-200 text-amber-700'}`}
                      >
                        Clear All
                      </button>
                    </div>
                  </div>

                  <div className="max-h-96 overflow-y-auto">
                    {/* Upcoming Due Dates Section */}
                    <div className={`px-4 py-2 text-xs font-bold border-b ${theme === 'dark' ? 'text-amber-400/70 border-amber-500/10' : 'text-amber-600 border-amber-100'}`}>
                      Upcoming Due Dates
                    </div>

                    {/* Render upcoming due dates */}
                    {(() => {
                      const now = new Date();
                      const nextWeek = new Date(now);
                      nextWeek.setDate(nextWeek.getDate() + 7);

                      // Get tasks with due dates within the next week that are not completed
                      const upcomingTasks = tasks
                        .filter(task =>
                          task.due_date &&
                          new Date(task.due_date).setHours(0,0,0,0) >= now.setHours(0,0,0,0) &&
                          new Date(task.due_date).setHours(0,0,0,0) <= nextWeek.setHours(0,0,0,0) &&
                          !task.completed
                        )
                        .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())
                        .slice(0, 5); // Limit to 5 upcoming tasks

                      if (upcomingTasks.length > 0) {
                        return (
                          <div className="px-2 py-2 space-y-1">
                            {upcomingTasks.map(task => {
                              const dueDate = new Date(task.due_date!);
                              const today = new Date();
                              today.setHours(0, 0, 0, 0);
                              let dateLabel = '';
                              const dayDifference = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                              if (dayDifference === 0) {
                                dateLabel = 'Today';
                              } else if (dayDifference === 1) {
                                dateLabel = 'Tomorrow';
                              } else if (dayDifference <= 7) {
                                dateLabel = `In ${dayDifference} days`;
                              } else {
                                dateLabel = dueDate.toLocaleDateString();
                              }

                              // Determine urgency based on closeness to due date
                              let urgencyClass = '';
                              if (dayDifference <= 1) {
                                urgencyClass = 'text-red-400 bg-red-900/20';
                              } else if (dayDifference <= 3) {
                                urgencyClass = 'text-amber-400 bg-amber-900/20';
                              } else {
                                urgencyClass = 'text-green-400 bg-green-900/20';
                              }

                              return (
                                <div key={`${task.id}-${task.created_at || Date.now()}`} className={`flex items-center justify-between px-3 py-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${urgencyClass}`}>
                                    {dateLabel}
                                  </span>
                                  <div className="flex-1 mx-2 overflow-hidden">
                                    <p className={`text-xs font-medium truncate ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>{task.title}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      } else {
                        return (
                          <div className={`px-4 py-3 text-xs ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>
                            No upcoming due dates
                          </div>
                        );
                      }
                    })()}

                    {/* Regular Notifications Section */}
                    <div className={`px-4 py-2 text-xs font-bold border-t border-b ${theme === 'dark' ? 'text-amber-400/70 border-amber-500/10' : 'text-amber-600 border-amber-100'}`}>
                      Recent Notifications
                    </div>

                    {/* Show active alerts first */}
                    {alerts.length === 0 && notificationHistory.length === 0 ? (
                      <div className={`px-4 py-6 text-center text-xs ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>
                        No notifications
                      </div>
                    ) : (
                      <>
                        {/* Active Alerts (will disappear after 5 seconds) */}
                        {alerts.map((alert: any) => (
                          <div key={alert.id} className={`flex items-start gap-3 px-4 py-3 border-b last:border-0 ${theme === 'dark' ? 'border-amber-500/10 hover:bg-white/5' : 'border-amber-50 hover:bg-amber-50/50'} transition-colors`}>
                            <div className="mt-0.5 flex-shrink-0">
                              {alert.type === 'success' ? (
                                <CheckCircle2 className="w-4 h-4 text-green-400" />
                              ) : alert.type === 'urgent' ? (
                                <AlertCircle className="w-4 h-4 text-red-400 animate-pulse" />
                              ) : (
                                <Info className="w-4 h-4 text-blue-400" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>{alert.message}</p>
                              {alert.task && (
                                <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
                                  {FINANCE_CATEGORIES[alert.task.category as keyof typeof FINANCE_CATEGORIES]?.label || alert.task.category}
                                </span>
                              )}
                              <p className={`text-[10px] mt-1 ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>
                                {new Date(alert.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • <span className="text-green-400 font-bold">NEW</span>
                              </p>
                            </div>
                            <button
                              onClick={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))}
                              className={`${theme === 'dark' ? 'text-amber-500/60 hover:text-amber-300' : 'text-gray-400 hover:text-gray-600'} flex-shrink-0`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}

                        {/* Notification History */}
                        {notificationHistory.length > 0 && (
                          <>
                            <div className={`px-4 py-2 text-xs font-bold border-b ${theme === 'dark' ? 'text-amber-400/50 border-amber-500/10' : 'text-amber-600 border-amber-100'}`}>
                              Notification History
                            </div>
                            {notificationHistory.map((alert: any) => (
                              <div key={`hist-${alert.id}`} className={`flex items-start gap-3 px-4 py-3 border-b last:border-0 opacity-70 ${theme === 'dark' ? 'border-amber-500/5 hover:bg-white/5' : 'border-amber-50 hover:bg-amber-50/30'} transition-colors`}>
                                <div className="mt-0.5 flex-shrink-0">
                                  {alert.type === 'success' ? (
                                    <CheckCircle2 className="w-4 h-4 text-green-400/70" />
                                  ) : alert.type === 'urgent' ? (
                                    <AlertCircle className="w-4 h-4 text-red-400/70" />
                                  ) : (
                                    <Info className="w-4 h-4 text-blue-400/70" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-white/60' : 'text-gray-600'}`}>{alert.message}</p>
                                  {alert.task && (
                                    <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-amber-500/5 text-amber-400/70' : 'bg-amber-100 text-amber-700/70'}`}>
                                      {FINANCE_CATEGORIES[alert.task.category as keyof typeof FINANCE_CATEGORIES]?.label || alert.task.category}
                                    </span>
                                  )}
                                  <p className={`text-[10px] mt-1 ${theme === 'dark' ? 'text-white/20' : 'text-gray-400'}`}>
                                    {new Date(alert.timestamp).toLocaleString([], { 
                                      month: 'short', 
                                      day: 'numeric',
                                      hour: '2-digit', 
                                      minute: '2-digit' 
                                    })}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>  {/* Close notifications dropdown container */}
          </div>  {/* Close flex items-center gap-2 container */}
        </div>  {/* Close main header content */}
      </header>  {/* Close header */}
      <div className="flex flex-1 overflow-hidden" key="main-content">

        {/* SIDEBAR */}
        {sidebarOpen && (
          <aside className={`w-64 flex-shrink-0 flex flex-col gap-4 p-4 overflow-y-auto border-r ${theme === 'dark' ? 'bg-[#111111] border-amber-500/20' : 'bg-white border-amber-200/60'}`}>

            {/* Stats */}
            <div className="space-y-2">
              <div className={`rounded-xl p-3 flex items-center justify-between ${theme === 'dark' ? 'bg-white/5' : 'bg-amber-50'}`}>
                <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Total Tasks</span>
                <span className={`font-black text-lg ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{stats.total}</span>
              </div>
              <div className={`rounded-xl p-3 flex items-center justify-between ${theme === 'dark' ? 'bg-blue-500/10' : 'bg-blue-50'}`}>
                <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-blue-400/70' : 'text-blue-500'}`}>Pending</span>
                <span className={`font-black text-lg ${theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}`}>{stats.pending}</span>
              </div>
              <div className={`rounded-xl p-3 flex items-center justify-between ${theme === 'dark' ? 'bg-green-500/10' : 'bg-green-50'}`}>
                <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-green-400/70' : 'text-green-500'}`}>Completed</span>
                <span className={`font-black text-lg ${theme === 'dark' ? 'text-green-300' : 'text-green-600'}`}>{stats.completed}</span>
              </div>

              {/* Upcoming Due Dates Stats */}
              <div className={`rounded-xl p-3 flex items-center justify-between ${theme === 'dark' ? 'bg-amber-500/10' : 'bg-amber-50'}`}>
                <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-amber-400/70' : 'text-amber-600'}`}>Due Dates</span>
                <span className={`font-black text-lg ${theme === 'dark' ? 'text-amber-300' : 'text-amber-600'}`}>{upcomingDueDates.today + upcomingDueDates.tomorrow + upcomingDueDates.nextWeek}</span>
              </div>
              {upcomingDueDates.overdue > 0 && (
                <div className={`rounded-xl p-3 flex items-center justify-between ${theme === 'dark' ? 'bg-red-500/10' : 'bg-red-50'}`}>
                  <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-red-400/70' : 'text-red-500'}`}>Overdue</span>
                  <span className={`font-black text-lg ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>{upcomingDueDates.overdue}</span>
                </div>
              )}
              {upcomingDueDates.today > 0 && (
                <div className={`rounded-xl p-3 flex items-center justify-between ${theme === 'dark' ? 'bg-orange-500/10' : 'bg-orange-50'}`}>
                  <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-orange-400/70' : 'text-orange-500'}`}>Due Today</span>
                  <span className={`font-black text-lg ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`}>{upcomingDueDates.today}</span>
                </div>
              )}
            </div>

            {/* Categories */}
            <div>
              <p className={`text-xs font-bold uppercase tracking-wider mb-2 px-1 ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>Categories</p>

              {/* Calculate total count based on current filter */}
              {(() => {
                const totalCount = tasks.filter(task => {
                  const statusMatch = filter === 'all' || (filter === 'pending' && !task.completed) || (filter === 'completed' && task.completed);
                  return statusMatch;
                }).length;
                return (
                  <button
                    onClick={() => {
                      setSelectedCategory('all');
                      setDashboardTasks([]); // Reset dashboard tasks to show filtered results
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-sm font-bold ${
                      selectedCategory === 'all'
                        ? 'bg-amber-500/20 text-amber-500'
                        : theme === 'dark' ? 'text-white/40 hover:text-white' : 'text-gray-400 hover:text-gray-700'
                    }`}
                  >
                    All Categories <span>{totalCount}</span>
                  </button>
                );
              })()}

              {Object.entries(FINANCE_CATEGORIES).map(([key, { icon: Icon, label }]) => {
                // Calculate count for this category based on current filter
                const categoryCount = tasks.filter(task => {
                  const statusMatch = filter === 'all' || (filter === 'pending' && !task.completed) || (filter === 'completed' && task.completed);
                  return task.category === key && statusMatch;
                }).length;

                return (
                  <button
                    key={key}
                    onClick={() => {
                      setSelectedCategory(key);
                      setDashboardTasks([]); // Reset dashboard tasks to show filtered results
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-sm font-bold ${
                      selectedCategory === key
                        ? 'bg-amber-500/10 text-amber-500'
                        : theme === 'dark' ? 'text-white/40 hover:text-white' : 'text-gray-400 hover:text-gray-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      {label}
                    </span>
                    <span>{categoryCount}</span>
                  </button>
                );
              })}
            </div>

            {/* Filters */}
            <div>
              <p className={`text-xs font-bold uppercase tracking-wider mb-2 px-1 ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>Filters</p>
              <button
                onClick={() => {
                  setFilter('all');
                  setSelectedCategory('all'); // Reset category to 'all' when clicking status filters
                  setDashboardTasks([]); // Reset dashboard tasks to show filtered results
                }}
                className={`w-full text-left px-3 py-2 rounded-lg transition-all text-sm font-bold ${
                  filter === 'all'
                    ? 'bg-amber-500/20 text-amber-500'
                    : theme === 'dark' ? 'text-white/40 hover:text-amber-300' : 'text-gray-400 hover:text-amber-600'
                }`}
              >
                All Tasks
              </button>
              <button
                onClick={() => {
                  setFilter('pending');
                  setSelectedCategory('all'); // Reset category to 'all' when clicking status filters
                  setDashboardTasks([]); // Reset dashboard tasks to show filtered results
                }}
                className={`w-full text-left px-3 py-2 rounded-lg transition-all text-sm font-bold ${
                  filter === 'pending'
                    ? 'bg-blue-500/20 text-blue-500'
                    : theme === 'dark' ? 'text-white/40 hover:text-blue-300' : 'text-gray-400 hover:text-blue-600'
                }`}
              >
                Pending
              </button>
              <button
                onClick={() => {
                  setFilter('completed');
                  setSelectedCategory('all'); // Reset category to 'all' when clicking status filters
                  setDashboardTasks([]); // Reset dashboard tasks to show filtered results
                }}
                className={`w-full text-left px-3 py-2 rounded-lg transition-all text-sm font-bold ${
                  filter === 'completed'
                    ? 'bg-green-500/20 text-green-500'
                    : theme === 'dark' ? 'text-white/40 hover:text-green-300' : 'text-gray-400 hover:text-green-600'
                }`}
              >
                Completed
              </button>
            </div>
          </aside>
        )}

        {/* MAIN CONTENT */}
        <main className={`flex-1 flex flex-col overflow-hidden ${theme === 'dark' ? 'bg-[#0a0a0a]' : 'bg-gray-50'}`}>

          {/* Main Header */}
          <div className={`flex items-center justify-between px-4 sm:px-6 py-4 border-b ${theme === 'dark' ? 'border-amber-500/10' : 'border-amber-100'}`}>
            <h1 className={`font-black text-xl ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Task Dashboard</h1>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`p-2 rounded-lg transition-all ${theme === 'dark' ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-400' : 'bg-amber-100 hover:bg-amber-200 text-amber-600'}`}
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

          {/* System Dashboards Section */}
          <div className={`p-4 border-b ${theme === 'dark' ? 'border-amber-500/10' : 'border-amber-100'}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Dapr Dashboard */}
              <div className={`rounded-2xl border p-4 ${theme === 'dark' ? 'bg-[#141414] border-amber-500/10' : 'bg-white border-amber-200/60'} shadow-sm`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className={`font-bold text-sm ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`}>Dapr Dashboard</h3>
                  <span className={`text-[10px] px-2 py-1 rounded-full ${theme === 'dark' ? 'bg-green-500/10 text-green-400' : 'bg-green-100 text-green-700'}`}>
                    Active
                  </span>
                </div>
                <p className={`text-xs mb-3 ${theme === 'dark' ? 'text-white/40' : 'text-gray-500'}`}>
                  Distributed Application Runtime for microservices
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Status</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>Running</p>
                  </div>
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Dashboard Port</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`}>8080</p>
                  </div>
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Version</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>1.16.9</p>
                  </div>
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Components</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`}>4 Active</p>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {/* Official Dapr Dashboard */}
                  <button
                    onClick={() => {
                      window.open('http://localhost:8080', '_blank');
                    }}
                    className={`inline-flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl text-sm font-bold transition-all shadow-lg hover:shadow-xl ${
                      theme === 'dark'
                        ? 'bg-gradient-to-r from-amber-70 to-orange-200 hover:from-amber-40 hover:to-orange-300 text-black border border-amber-400/50'
                        : 'bg-gradient-to-r from-amber-70 to-orange-200 hover:from-amber-40 hover:to-orange-300 text-white border border-amber-400/50'
                    }`}
                  >
                    <Box className="w-5 h-5" />
                    🎯 Official Dapr Dashboard
                    <ExternalLink className="w-4 h-4" />
                  </button>
                  <div className={`text-[10px] p-2 rounded border ${theme === 'dark' ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
                    <strong>ℹ️ Shows:</strong> Components, Subscriptions, Actors, Logs
                  </div>
                  <div className={`text-[10px] p-2 rounded border ${theme === 'dark' ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-green-50 border-green-200 text-green-700'}`}>
                    <strong>✅ Status:</strong> <span className="font-bold text-green-500">HEALTHY</span> - 2 Components, 3 Subscriptions, Actors Ready
                  </div>
                  <div className={`text-[10px] p-2 rounded border ${theme === 'dark' ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
                    <strong>💻 Access:</strong> http://localhost:8080
                  </div>
                </div>
              </div>

              {/* Kafka UI (Redpanda Console) */}
              <div className={`rounded-2xl border p-4 ${theme === 'dark' ? 'bg-[#141414] border-amber-500/10' : 'bg-white border-amber-200/60'} shadow-sm`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className={`font-bold text-sm ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`}>Kafka UI (Redpanda Console)</h3>
                  <span className={`text-[10px] px-2 py-1 rounded-full ${theme === 'dark' ? 'bg-green-500/10 text-green-400' : 'bg-green-100 text-green-700'}`}>
                    Active
                  </span>
                </div>
                <p className={`text-xs mb-3 ${theme === 'dark' ? 'text-white/40' : 'text-gray-500'}`}>
                Kafka/Redpanda message broker UI for monitoring topics and messages
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Status</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>Running</p>
                  </div>
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Port</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`}>8081</p>
                  </div>
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Broker</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>Redpanda</p>
                  </div>
                  <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <p className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Topics</p>
                    <p className={`font-bold ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`}>Real-time</p>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {/* Official Redpanda Console */}
                  <a
                    href="http://localhost:8081"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl text-sm font-bold transition-all shadow-lg hover:shadow-xl ${
                      theme === 'dark'
                        ? 'bg-gradient-to-r from-amber-70 to-amber-200 hover:from-amber-200 hover:to-amber-300 text-white border border-amber-400/50'
                        : 'bg-gradient-to-r from-amber-70 to-amber-200 hover:from-amber-200 hover:to-amber-300 text-white border border-amber-400/50'
                    }`}
                  >
                    <Network className="w-5 h-5" />
                    🎯 Official Redpanda Console
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <div className={`text-[10px] p-2 rounded border ${theme === 'dark' ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-700'}`}>
                    <strong>📚 Topics:</strong> task-events, reminders, task-updates
                  </div>
                  <div className={`text-[10px] p-2 rounded border ${theme === 'dark' ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
                    <strong>💻 CLI:</strong> kubectl exec -n redpanda redpanda-0 -- rpk topic list
                  </div>
                  <div className={`text-[10px] p-2 rounded border ${theme === 'dark' ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-green-50 border-green-200 text-green-700'}`}>
                    <strong>✅ URL:</strong> http://localhost:8081
                  </div>
                  
                </div>
              </div>
            </div>
          </div>

          {/* Search, Filter, and Sort Bar */}
          <div className={`p-4 sm:p-6 border-b ${theme === 'dark' ? 'border-amber-500/10 bg-[#111111]/50' : 'border-amber-100 bg-white/50'}`}>
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Left Section: Search and Tag Filter */}
              <div className="flex-1 space-y-4">
                {/* Search Bar */}
                <SearchBar
                  onSearch={setSearchQuery}
                  placeholder="Search tasks by title or description..."
                  theme={theme}
                />
                
              
              </div>

              {/* Right Section: Sort and Clear Filters */}
              <div className="flex flex-col sm:flex-row gap-4 lg:items-end">
                {/* Sort Dropdown */}
                <SortDropdown
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSortChange={(by, order) => {
                    setSortBy(by);
                    setSortOrder(order);
                  }}
                  theme={theme}
                />

                {/* Clear Filters Button */}
                {(searchQuery || selectedTag || sortBy !== 'created_at' || sortOrder !== 'desc') && (
                  <div className="flex items-end">
                    <Button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedTag(null);
                        setSortBy('created_at');
                        setSortOrder('desc');
                      }}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        theme === 'dark'
                          ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30'
                          : 'bg-red-50 hover:bg-red-100 text-red-600 border border-red-200'
                      }`}
                    >
                      <X className="w-4 h-4" />
                      Clear Filters
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Active Filters Summary */}
            {(searchQuery || selectedTag) && (
              <div className={`mt-4 flex items-center gap-2 flex-wrap ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
                <Filter className="w-3.5 h-3.5" />
                <span className="text-xs font-semibold">Active Filters:</span>
                {searchQuery && (
                  <span className={`text-xs px-2 py-1 rounded-full ${theme === 'dark' ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
                    Search: "{searchQuery}"
                  </span>
                )}
                {selectedTag && (
                  <span className={`text-xs px-2 py-1 rounded-full ${theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                    Tag: {selectedTag}
                  </span>
                )}
                <span className={`text-xs ${theme === 'dark' ? 'text-white/40' : 'text-gray-400'}`}>
                  ({filteredTasks.length} tasks found)
                </span>
              </div>
            )}
          </div>

          {/* Task List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
            {displayTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 gap-4">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${theme === 'dark' ? 'bg-amber-500/10' : 'bg-amber-100'}`}>
                  <CheckCircle2 className={`w-8 h-8 ${theme === 'dark' ? 'text-amber-400/40' : 'text-amber-400'}`} />
                </div>
                <p className={`font-bold text-lg ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>No tasks yet</p>
                <p className={`text-sm ${theme === 'dark' ? 'text-white/20' : 'text-gray-400'}`}>Add your first task to get started</p>
                <Button
                  onClick={() => setShowAddModal(true)}
                  className="bg-amber-400 hover:bg-amber-300 text-black font-bold">
                  Add First Task
                </Button>
              </div>
            ) : (
              displayTasks.map((task) => {
                const isEditing = editingTask === task.id;
                return (
                  <motion.div
                    key={`${task.id}-${task.created_at}`}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                      theme === 'dark'
                        ? `bg-[#141414] border-amber-500/10 hover:border-amber-500/20 ${task.completed ? 'opacity-60' : ''}`
                        : `bg-white border-amber-200/60 hover:border-amber-300 shadow-sm ${task.completed ? 'opacity-60' : ''}`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className={`font-bold text-sm sm:text-base truncate ${
                            task.completed
                              ? theme === 'dark' ? 'line-through text-white/30' : 'line-through text-gray-400'
                              : theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {task.title}
                          </h3>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${PRIORITY_COLORS[task.priority]}`}>
                            {task.priority}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            task.completed
                              ? 'text-green-400 bg-green-400/10 border border-green-400/20'
                              : 'text-blue-400 bg-blue-400/10 border border-blue-400/20'
                          }`}>
                            {task.completed ? 'COMPLETED' : 'PENDING'}
                          </span>
                        </div>
                        <p className={`text-xs sm:text-sm mb-2 ${theme === 'dark' ? 'text-white/40' : 'text-gray-500'}`}>{task.description}</p>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: FINANCE_CATEGORIES[task.category].color + '20',
                              color: FINANCE_CATEGORIES[task.category].color
                            }}
                          >
                            {FINANCE_CATEGORIES[task.category].label}
                          </span>
                          {task.amount && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
                              ${task.amount}
                            </span>
                          )}
                          {task.due_date && (() => {
                            const dueDate = new Date(task.due_date);
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            const dayDifference = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                            let dateClass = '';
                            let dateLabel = new Date(task.due_date).toLocaleDateString();

                            if (dayDifference < 0) { // Overdue
                              dateClass = 'bg-red-500/20 text-red-600 border border-red-500/30';
                              dateLabel = `OVERDUE: ${dateLabel}`;
                            } else if (dayDifference === 0) { // Due today
                              dateClass = 'bg-orange-500/20 text-orange-600 border border-orange-500/30 animate-pulse';
                              dateLabel = `TODAY: ${dateLabel}`;
                            } else if (dayDifference === 1) { // Due tomorrow
                              dateClass = 'bg-amber-500/20 text-amber-600 border border-amber-500/30';
                              dateLabel = `TOMORROW: ${dateLabel}`;
                            } else if (dayDifference <= 3) { // Due in next 3 days
                              dateClass = 'bg-yellow-500/20 text-yellow-600 border border-yellow-500/30';
                            } else if (dayDifference <= 7) { // Due in next week
                              dateClass = 'bg-blue-500/20 text-blue-600 border border-blue-500/30';
                            } else { // Due later
                              dateClass = 'bg-cyan-500/20 text-cyan-600 border border-cyan-500/30';
                            }

                            return (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${dateClass}`}>
                                {dateLabel}
                              </span>
                            );
                          })()}
                          {task.remind_at && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
                              Reminder: {new Date(task.remind_at).toLocaleString()}
                            </span>
                          )}
                          {task.recurrence_pattern && task.recurrence_pattern !== 'NONE' && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                              {task.recurrence_pattern.toLowerCase()}
                            </span>
                          )}
                          {task.tags && task.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {task.tags.map((tag, index) => (
                                <span key={index} className={`text-[10px] px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-white/5 text-white/40' : 'bg-gray-100 text-gray-500'}`}>
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Edit Form */}
                    {isEditing && (
                      <div className="mt-4 space-y-2">
                        <Input
                          value={editForm.title}
                          onChange={e => setEditForm({...editForm, title: e.target.value})}
                          className={`${theme === 'dark' ? 'bg-white/5 border-amber-500/20 text-white' : 'bg-amber-50 border-amber-300 text-gray-900'}`}
                        />
                        <select
                          value={editForm.priority}
                          onChange={e => setEditForm({...editForm, priority: e.target.value as any})}
                          className={`w-full border rounded-lg px-3 py-2 text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/20 text-white' : 'bg-amber-50 border-amber-300 text-gray-900'}`}
                        >
                          <option value="LOW">Low Priority</option>
                          <option value="MEDIUM">Medium Priority</option>
                          <option value="HIGH">High Priority</option>
                          <option value="URGENT">Urgent</option>
                        </select>
                        <select
                          value={editForm.recurrence_pattern}
                          onChange={e => setEditForm({...editForm, recurrence_pattern: e.target.value as any})}
                          className={`w-full border rounded-lg px-3 py-2 text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/20 text-white' : 'bg-amber-50 border-amber-300 text-gray-900'}`}
                        >
                          <option value="NONE">No Repeat</option>
                          <option value="DAILY">Daily</option>
                          <option value="WEEKLY">Weekly</option>
                          <option value="MONTHLY">Monthly</option>
                          <option value="YEARLY">Yearly</option>
                        </select>
                        <Input
                          type="date"
                          value={editForm.due_date}
                          onChange={e => setEditForm({...editForm, due_date: e.target.value})}
                          className={`${theme === 'dark' ? 'bg-white/5 border-amber-500/20 text-white' : 'bg-amber-50 border-amber-300 text-gray-900'}`}
                        />
                        <Input
                          type="datetime-local"
                          value={editForm.remind_at}
                          onChange={e => setEditForm({...editForm, remind_at: e.target.value})}
                          className={`${theme === 'dark' ? 'bg-white/5 border-amber-500/20 text-white' : 'bg-amber-50 border-amber-300 text-gray-900'}`}
                        />
                        <Input
                          value={editForm.tags}
                          onChange={e => setEditForm({...editForm, tags: e.target.value})}
                          placeholder="Tags (comma-separated)"
                          className={`${theme === 'dark' ? 'bg-white/5 border-amber-500/20 text-white' : 'bg-amber-50 border-amber-300 text-gray-900'}`}
                        />
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        onClick={() => handleToggleComplete(task.id)}
                        variant="outline"
                        size="sm"
                        className={`${
                          task.completed
                            ? 'border-green-500/30 text-green-400 hover:bg-green-500/10'
                            : 'border-amber-400/20 text-amber-400 hover:bg-amber-500/10'
                        }`}
                      >
                        {task.completed ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                      </Button>

                      {isEditing ? (
                        <>
                          <Button
                            onClick={() => handleSaveEdit(task.id)}
                            className="flex-1 bg-gradient-to-r from-amber-400 to-amber-300 text-black font-black rounded-xl text-xs sm:text-sm shadow-lg shadow-amber-400/20">
                            <Save className="w-3 h-3 mr-1" /> Save
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => setEditingTask(null)}
                            className={`rounded-xl text-xs sm:text-sm ${theme === 'dark' ? 'border-amber-400/20 text-amber-400' : 'border-amber-300 text-amber-600'}`}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleStartEdit(task)}
                            className={`${theme === 'dark' ? 'border-amber-400/20 text-amber-400 hover:bg-amber-500/10' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteTask(task.id)}
                            className={`${theme === 'dark' ? 'border-red-500/20 text-red-400 hover:bg-red-500/10' : 'border-red-300 text-red-500 hover:bg-red-50'}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </main>

        {/* AI CHAT */}
        {showChat && (
          <aside className={`w-80 flex-shrink-0 flex flex-col border-l ${theme === 'dark' ? 'bg-[#0f0f0f] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <div className={`flex items-center justify-between px-4 py-3 border-b ${theme === 'dark' ? 'border-amber-500/20' : 'border-amber-100'}`}>
              <div>
                <p className={`font-black text-sm ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>AI CHATBOT</p>
                <p className={`text-[10px] ${theme === 'dark' ? 'text-amber-400/50' : 'text-amber-500'}`}>FinanceTodo Intelligence</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowChat(false)}
                className={`${theme === 'dark' ? 'text-amber-500 hover:bg-amber-500/10' : 'text-amber-600 hover:bg-amber-50'}`}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className={`text-center text-xs mt-8 px-4 py-3 rounded-xl ${theme === 'dark' ? 'text-white/30 bg-white/5' : 'text-gray-400 bg-amber-50'}`}>
                  "Try: 'Add 5000 Dubai hotel' or 'Finance summary'"
                </div>
              )}
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-amber-400 text-black font-semibold'
                      : theme === 'dark' ? 'bg-white/10 text-white/80' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Commands */}
            <div className={`px-3 py-2 border-t flex flex-wrap gap-1 ${theme === 'dark' ? 'border-amber-500/10' : 'border-amber-100'}`}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('all');
                  setSelectedCategory('all');
                  setShowHistory(false);
                  handleQuickCommand("show my tasks");
                }}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/10 text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/5' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                📋 Tasks
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('pending');
                  setSelectedCategory('all');
                  setShowHistory(false);
                  handleQuickCommand("pending tasks");
                }}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/10 text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/5' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                ⏳ Pending
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('completed');
                  setSelectedCategory('all');
                  setShowHistory(false);
                  handleQuickCommand("show completed tasks");
                }}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/10 text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/5' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                ✅ Completed
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuickCommand("finance summary")}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/10 text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/5' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                💰 Finance
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('all');
                  setSelectedCategory('all');
                  handleQuickCommand("dashboard status");
                }}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/10 text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/5' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                📊 Status
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('all');
                  setSelectedCategory('all');
                  handleQuickCommand("all categories");
                }}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/40 text-amber-500/70 hover:text-amber-300 hover:bg-amber-300/5' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                📂 Categories
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter('all');
                  setSelectedCategory('all');
                  handleQuickCommand("last 30 days history");
                }}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/10 text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/5' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                📅 History
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleHelpButton}
                className={`text-[10px] sm:text-xs ${theme === 'dark' ? 'border-amber-400/30 text-amber-300 hover:bg-amber-500/10' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                ❓ Help
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleVoiceAction} // Apne voice handle function ka naam yahan likhen
                className={`flex items-center gap-2 text-[10px] sm:text-xs ${
                  isSpeechRecognitionDisabled 
                    ? 'opacity-50 cursor-not-allowed' 
                    : theme === 'dark' 
                      ? 'border-amber-400/30 text-amber-300 hover:bg-amber-500/10' 
                      : 'border-amber-300 text-amber-600 hover:bg-amber-50'
                } ${isRecording ? 'animate-pulse bg-red-500/20' : ''}`}
              >
                <Mic className={isRecording ? 'text-red-500' : (theme === 'dark' ? 'text-amber-300' : 'text-amber-600')} />
                {isRecording ? 'Listening...' : 'Voice'}
              </Button>
            </div>

            {/* Input */}
            <div className={`flex items-center gap-2 p-3 border-t ${theme === 'dark' ? 'border-amber-500/10' : 'border-amber-100'}`}>
              <Input
                value={inputMessage}
                onChange={e => setInputMessage(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                placeholder="Ask anything..."
                className={`rounded-xl flex-1 text-sm h-11 ${theme === 'dark' ? 'bg-white/5 border-amber-400/20 text-white placeholder:text-white/30 focus:border-amber-400/50' : 'bg-gray-50 border-amber-300 text-gray-900 placeholder:text-gray-400 focus:border-amber-400'}`}
              />
              <Button
                onClick={handleSendMessage}
                disabled={loading}
                className="bg-amber-400 hover:bg-amber-300 text-black h-11 w-11 p-0 rounded-xl flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </aside>
        )}
      </div>

      {/* ADD TASK MODAL */}
      {showAddModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className={`w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto ${theme === 'dark' ? 'bg-[#141414] border border-amber-500/20' : 'bg-white border border-amber-200'}`}
            onClick={e => e.stopPropagation()}
          >
            <h2 className={`font-black text-lg ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Initialize New Task</h2>

            <Input
              value={addForm.title}
              onChange={e => setAddForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Task Title"
              className={`h-10 sm:h-12 rounded-xl text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white placeholder:text-white/30' : 'bg-gray-50 border-amber-300 text-gray-900 placeholder:text-gray-400'}`}
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={addForm.priority}
                onChange={e => setAddForm(prev => ({...prev, priority: e.target.value as any}))}
                className={`border rounded-xl h-10 sm:h-12 px-4 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white' : 'bg-gray-50 border-amber-300 text-gray-900'}`}
              >
                <option value="LOW">Low Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="HIGH">High Priority</option>
                <option value="URGENT">Urgent</option>
              </select>
              <select
                value={addForm.recurrence_pattern}
                onChange={e => setAddForm(prev => ({...prev, recurrence_pattern: e.target.value as any}))}
                className={`border rounded-xl h-10 sm:h-12 px-4 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white' : 'bg-gray-50 border-amber-300 text-gray-900'}`}
              >
                <option value="NONE">No Repeat</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>

            <select
              value={addForm.category}
              onChange={e => setAddForm(prev => ({ ...prev, category: e.target.value as any }))}
              className={`w-full border rounded-xl h-10 sm:h-12 px-3 sm:px-4 focus:ring-1 focus:ring-amber-500/50 text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white' : 'bg-gray-50 border-amber-300 text-gray-900'}`}
            >
              <option value="">Select Category</option>
              {Object.entries(FINANCE_CATEGORIES).map(([key, { label }]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>

            {/* Tags Selection */}
            <div>
              <label className={`text-xs font-semibold mb-2 block ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Tags</label>
              <div className="flex flex-wrap gap-2">
                {['Work', 'Study', 'Personal', 'Finance', 'Health', 'Shopping', 'Bills', 'Investment', 'Savings', 'Emergency'].map((tag) => {
                  const isSelected = addForm.tags.includes(tag);
                  const tagColors: Record<string, string> = {
                    Work: 'bg-blue-500',
                    Study: 'bg-purple-500',
                    Personal: 'bg-green-500',
                    Finance: 'bg-amber-500',
                    Health: 'bg-red-500',
                    Shopping: 'bg-pink-500',
                    Bills: 'bg-orange-500',
                    Investment: 'bg-indigo-500',
                    Savings: 'bg-emerald-500',
                    Emergency: 'bg-rose-500',
                  };
                  
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setAddForm(prev => ({
                          ...prev,
                          tags: isSelected 
                            ? prev.tags.filter(t => t !== tag)
                            : [...prev.tags, tag]
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        isSelected
                          ? `${tagColors[tag]} text-white shadow-lg scale-105`
                          : theme === 'dark'
                            ? 'bg-white/10 text-white/60 hover:bg-white/20'
                            : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                      }`}
                    >
                      {tag}
                      {isSelected && <span className="ml-1">✓</span>}
                    </button>
                  );
                })}
              </div>
              {addForm.tags.length > 0 && (
                <p className={`text-xs mt-2 ${theme === 'dark' ? 'text-white/30' : 'text-gray-400'}`}>
                  Selected: {addForm.tags.join(', ')}
                </p>
              )}
            </div>

            {/* Due Date */}
            <div>
              <label className={`text-xs font-semibold mb-1 block ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Due Date</label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={addForm.due_date}
                  onChange={e => setAddForm(prev => ({ ...prev, due_date: e.target.value }))}
                  className={`flex-1 border rounded-xl h-10 sm:h-12 px-3 sm:px-4 text-sm focus:ring-2 focus:ring-amber-500/50 ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white' : 'bg-gray-50 border-amber-300 text-gray-900'}`}
                />
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setAddForm(prev => ({ ...prev, due_date: new Date().toISOString().split('T')[0] }))}
                  className={`text-xs px-2 py-1 rounded border ${theme === 'dark' ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/30' : 'bg-amber-100 hover:bg-amber-200 text-amber-700 border-amber-300'}`}
                >
                  Today
                </button>
                <button
                  onClick={() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    setAddForm(prev => ({ ...prev, due_date: tomorrow.toISOString().split('T')[0] }));
                  }}
                  className={`text-xs px-2 py-1 rounded border ${theme === 'dark' ? 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border-blue-500/30' : 'bg-blue-100 hover:bg-blue-200 text-blue-700 border-blue-300'}`}
                >
                  Tomorrow
                </button>
                <button
                  onClick={() => {
                    const nextWeek = new Date();
                    nextWeek.setDate(nextWeek.getDate() + 7);
                    setAddForm(prev => ({ ...prev, due_date: nextWeek.toISOString().split('T')[0] }));
                  }}
                  className={`text-xs px-2 py-1 rounded border ${theme === 'dark' ? 'bg-green-500/20 hover:bg-green-500/30 text-green-300 border-green-500/30' : 'bg-green-100 hover:bg-green-200 text-green-700 border-green-300'}`}
                >
                  +7 Days
                </button>
              </div>
            </div>

            {/* Reminder */}
            <div>
              <label className={`text-xs font-semibold mb-1 block ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>Reminder</label>
              <div className="flex gap-2">
                <input
                  type="datetime-local"
                  value={addForm.remind_at}
                  onChange={e => setAddForm(prev => ({ ...prev, remind_at: e.target.value }))}
                  className={`flex-1 border rounded-xl h-10 sm:h-12 px-3 sm:px-4 text-sm focus:ring-2 focus:ring-amber-500/50 ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white' : 'bg-gray-50 border-amber-300 text-gray-900'}`}
                />
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => {
                    const now = new Date();
                    setAddForm(prev => ({ ...prev, remind_at: now.toISOString().slice(0, 16) }));
                  }}
                  className={`text-xs px-2 py-1 rounded border ${theme === 'dark' ? 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border-purple-500/30' : 'bg-purple-100 hover:bg-purple-200 text-purple-700 border-purple-300'}`}
                >
                  Now
                </button>
                <button
                  onClick={() => {
                    const oneHourFromNow = new Date();
                    oneHourFromNow.setHours(oneHourFromNow.getHours() + 1);
                    setAddForm(prev => ({ ...prev, remind_at: oneHourFromNow.toISOString().slice(0, 16) }));
                  }}
                  className={`text-xs px-2 py-1 rounded border ${theme === 'dark' ? 'bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border-indigo-500/30' : 'bg-indigo-100 hover:bg-indigo-200 text-indigo-700 border-indigo-300'}`}
                >
                  +1 Hour
                </button>
                <button
                  onClick={() => {
                    if (!addForm.due_date) {
                      triggerAlert('Please set a due date first to use this reminder shortcut.', 'info');
                      return;
                    }
                    const due = new Date(addForm.due_date);
                    if (isNaN(due.getTime())) {
                      triggerAlert('Invalid due date. Please set a valid date first.', 'info');
                      return;
                    }
                    const oneDayBeforeDue = new Date(due);
                    oneDayBeforeDue.setDate(oneDayBeforeDue.getDate() - 1);
                    setAddForm(prev => ({ ...prev, remind_at: oneDayBeforeDue.toISOString().slice(0, 16) }));
                  }}
                  className={`text-xs px-2 py-1 rounded border ${theme === 'dark' ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border-cyan-500/30' : 'bg-cyan-100 hover:bg-cyan-200 text-cyan-700 border-cyan-300'}`}
                >
                  1 Day Before
                </button>
              </div>
            </div>

            <Input
              value={addForm.amount}
              onChange={e => setAddForm(prev => ({ ...prev, amount: e.target.value }))}
              placeholder="Amount (Optional)"
              className={`h-10 sm:h-12 rounded-xl px-3 sm:px-4 text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white placeholder:text-white/30' : 'bg-white border-amber-300 text-gray-900 placeholder:text-gray-400'}`}
            />
            <Input
              value={addForm.description}
              onChange={e => setAddForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Description (Optional)"
              className={`h-10 sm:h-12 rounded-xl px-3 sm:px-4 text-sm ${theme === 'dark' ? 'bg-[#1a1a1a] border-amber-500/30 text-white placeholder:text-white/30' : 'bg-white border-amber-300 text-gray-900 placeholder:text-gray-400'}`}
            />

            <div className="flex gap-3">
              <Button
                onClick={handleAddTask}
                className="flex-1 bg-amber-400 hover:bg-amber-300 text-black font-black h-10 sm:h-12 rounded-xl text-sm">
                CREATE TASK
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowAddModal(false)}
                className={`h-10 sm:h-12 rounded-xl text-sm ${theme === 'dark' ? 'border-amber-500/30 text-amber-400 hover:bg-amber-500/10' : 'border-amber-300 text-amber-600 hover:bg-amber-50'}`}
              >
                CANCEL
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
  
