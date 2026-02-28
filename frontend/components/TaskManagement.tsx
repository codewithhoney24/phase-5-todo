'use client';

import { useState, useEffect } from 'react';
import { useChatKit } from '@/contexts/ChatKitContext';
import { 
  Calendar, 
  Clock, 
  Tag, 
  Repeat, 
  Flag, 
  Plus, 
  X, 
  Check, 
  Edit2, 
  Trash2,
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  Tag as TagIcon,
  Repeat as RepeatIcon,
  Flag as FlagIcon
} from 'lucide-react';

interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  amount?: number;
  dueDate?: Date;
  remindAt?: Date;
  recurrencePattern?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  tags: string[];
  status: 'pending' | 'in_progress' | 'completed';
  userId: string;
}

interface TaskManagementProps {
  userId: string;
}

export default function TaskManagement({ userId }: TaskManagementProps) {
  const { tasks, addTask, updateTask, deleteTask } = useChatKit();
  const [showForm, setShowForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Expense',
    amount: '',
    dueDate: '',
    remindAt: '',
    recurrencePattern: 'none',
    priority: 'medium',
    tags: ''
  });

  // Reset form when toggling form visibility
  useEffect(() => {
    if (!showForm) {
      setFormData({
        title: '',
        description: '',
        category: 'Expense',
        amount: '',
        dueDate: '',
        remindAt: '',
        recurrencePattern: 'none',
        priority: 'medium',
        tags: ''
      });
      setEditingTaskId(null);
    }
  }, [showForm]);

  // Prefill form when editing
  useEffect(() => {
    if (editingTaskId) {
      const task = tasks.find(t => t.id === editingTaskId);
      if (task) {
        setFormData({
          title: task.title || '',
          description: task.description || '',
          category: task.category || 'Expense',
          amount: task.amount ? String(task.amount) : '',
          dueDate: task.dueDate ? (typeof task.dueDate === 'string' ? task.dueDate : new Date(task.dueDate).toISOString().split('T')[0]) : '',
          remindAt: task.remindAt ? (typeof task.remindAt === 'string' ? task.remindAt : new Date(task.remindAt).toISOString()) : '',
          recurrencePattern: task.recurrencePattern || 'none',
          priority: task.priority || 'medium',
          tags: task.tags ? task.tags.join(', ') : ''
        });
        setShowForm(true);
      }
    }
  }, [editingTaskId, tasks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const taskData = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      amount: formData.amount ? parseFloat(formData.amount) : undefined,
      dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
      remindAt: formData.remindAt ? new Date(formData.remindAt) : undefined,
      recurrencePattern: formData.recurrencePattern as 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly',
      priority: formData.priority as 'low' | 'medium' | 'high' | 'urgent',
      tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
      userId: userId
    };

    if (editingTaskId) {
      await updateTask(editingTaskId, taskData);
    } else {
      await addTask(taskData);
    }

    setShowForm(false);
    setFormData({
      title: '',
      description: '',
      category: 'Expense',
      amount: '',
      dueDate: '',
      remindAt: '',
      recurrencePattern: 'none',
      priority: 'medium',
      tags: ''
    });
  };

  const handleEdit = (task: Task) => {
    setEditingTaskId(task.id);
  };

  const handleDelete = async (taskId: string) => {
    await deleteTask(taskId);
  };

  const handleToggleStatus = async (task: Task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    await updateTask(task.id, { 
      ...task, 
      status: newStatus,
      dueDate: task.dueDate instanceof Date ? task.dueDate : task.dueDate ? new Date(task.dueDate) : undefined,
      remindAt: task.remindAt instanceof Date ? task.remindAt : task.remindAt ? new Date(task.remindAt) : undefined
    });
  };

  // Filter tasks by user
  const userTasks = tasks.filter(task => task.userId === userId);

  return (
    <div className="p-6 bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-amber-500/20">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-amber-400">Task Management</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-600 text-black font-bold px-4 py-2 rounded-xl hover:from-amber-600 hover:to-orange-700 transition-all"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add Task'}
        </button>
      </div>

      {/* Add/Edit Task Form */}
      {showForm && (
        <div className="mb-6 p-4 bg-black/30 rounded-xl border border-amber-500/20">
          <h3 className="text-lg font-semibold text-amber-300 mb-4">
            {editingTaskId ? 'Edit Task' : 'Add New Task'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-amber-200 mb-1">Task Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full bg-gray-800 border border-amber-500/30 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-amber-200 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-gray-800 border border-amber-500/30 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400 h-20"
                  placeholder="Enter task details..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-amber-200 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full bg-gray-800 border border-amber-500/30 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="Expense">Expense</option>
                  <option value="Income">Income</option>
                  <option value="Bill">Bill</option>
                  <option value="Savings">Savings</option>
                  <option value="Investment">Investment</option>
                  <option value="Education">Education</option>
                  <option value="Health">Health</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Debt">Debt</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-amber-200 mb-1">Amount</label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  className="w-full bg-gray-800 border border-amber-500/30 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-amber-200 mb-1">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({...formData, priority: e.target.value})}
                  className="w-full bg-gray-800 border border-amber-500/30 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-amber-200 mb-1">Due Date</label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-amber-500" />
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                    className="w-full bg-gray-800 border border-amber-500/30 rounded-lg pl-10 pr-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-amber-200 mb-1">Remind At</label>
                <div className="relative">
                  <ClockIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-amber-500" />
                  <input
                    type="date"
                    value={formData.remindAt}
                    onChange={(e) => setFormData({...formData, remindAt: e.target.value})}
                    className="w-full bg-gray-800 border border-amber-500/30 rounded-lg pl-10 pr-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-amber-200 mb-1">Recurrence</label>
                <select
                  value={formData.recurrencePattern}
                  onChange={(e) => setFormData({...formData, recurrencePattern: e.target.value})}
                  className="w-full bg-gray-800 border border-amber-500/30 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="none">None</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-amber-200 mb-1">Tags (comma-separated)</label>
                <div className="relative">
                  <TagIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-amber-500" />
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({...formData, tags: e.target.value})}
                    placeholder="work, personal, urgent"
                    className="w-full bg-gray-800 border border-amber-500/30 rounded-lg pl-10 pr-3 py-2 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-black font-bold px-4 py-2 rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all"
              >
                <Check className="w-4 h-4" />
                {editingTaskId ? 'Update Task' : 'Add Task'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingTaskId(null);
                }}
                className="flex items-center gap-2 bg-gradient-to-r from-gray-500 to-gray-700 text-white font-bold px-4 py-2 rounded-xl hover:from-gray-600 hover:to-gray-800 transition-all"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tasks List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-amber-300">Your Tasks ({userTasks.length})</h3>

        {userTasks.length === 0 ? (
          <p className="text-amber-500/60 italic">No tasks yet. Add your first task!</p>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {userTasks.map((task) => (
              <div
                key={task.id}
                className={`p-4 rounded-xl border transition-all ${
                  task.status === 'completed'
                    ? 'bg-green-900/20 border-green-500/30'
                    : task.status === 'in_progress'
                    ? 'bg-blue-900/20 border-blue-500/30'
                    : 'bg-gray-800/50 border-amber-500/20'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`font-semibold ${
                        task.status === 'completed' ? 'line-through text-green-400' : 'text-white'
                      }`}>
                        {task.title}
                      </h4>

                      {/* Priority Indicator */}
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        task.priority === 'low' ? 'bg-blue-500/20 text-blue-300' :
                        task.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        task.priority === 'high' ? 'bg-orange-500/20 text-orange-300' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {task.priority.toUpperCase()}
                      </span>

                      {/* Status Indicator */}
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        task.status === 'completed' ? 'bg-green-500/20 text-green-300' :
                        task.status === 'in_progress' ? 'bg-blue-500/20 text-blue-300' :
                        'bg-amber-500/20 text-amber-300'
                      }`}>
                        {task.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>

                    <p className="text-amber-200/70 text-sm mb-2">{task.description}</p>

                    <div className="flex flex-wrap gap-2 text-xs">
                      {/* Category */}
                      <span className="bg-purple-500/20 text-purple-300 px-2 py-1 rounded">
                        {task.category}
                      </span>

                      {/* Amount */}
                      {task.amount && (
                        <span className="bg-indigo-500/20 text-indigo-300 px-2 py-1 rounded">
                          ${task.amount}
                        </span>
                      )}

                      {/* Due Date */}
                      {task.dueDate && (
                        <span className="flex items-center gap-1 bg-cyan-500/20 text-cyan-300 px-2 py-1 rounded">
                          <CalendarIcon className="w-3 h-3" />
                          {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}

                      {/* Recurrence */}
                      {task.recurrencePattern && task.recurrencePattern !== 'none' && (
                        <span className="flex items-center gap-1 bg-teal-500/20 text-teal-300 px-2 py-1 rounded">
                          <RepeatIcon className="w-3 h-3" />
                          {task.recurrencePattern}
                        </span>
                      )}

                      {/* Tags */}
                      {task.tags && task.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {task.tags.map((tag, index) => (
                            <span
                              key={index}
                              className="flex items-center gap-1 bg-pink-500/20 text-pink-300 px-2 py-1 rounded"
                            >
                              <TagIcon className="w-3 h-3" />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => handleToggleStatus(task)}
                      className={`p-2 rounded-lg ${
                        task.status === 'completed'
                          ? 'bg-green-500/20 hover:bg-green-500/30 text-green-300'
                          : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300'
                      }`}
                      title={task.status === 'completed' ? 'Mark as pending' : 'Mark as completed'}
                    >
                      {task.status === 'completed' ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                    </button>

                    <button
                      onClick={() => handleEdit(task)}
                      className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300"
                      title="Edit task"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDelete(task.id)}
                      className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300"
                      title="Delete task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}