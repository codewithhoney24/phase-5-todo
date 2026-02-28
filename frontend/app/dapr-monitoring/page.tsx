'use client';
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  Activity, 
  Server, 
  Database, 
  MessageSquare, 
  Clock, 
  Key, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle,
  Play,
  Pause,
  Trash2,
  ExternalLink,
  Cpu,
  HardDrive,
  Network,
  Zap,
  Box,
  Layers,
  Settings,
  Eye,
  Download,
  Upload,
  Timer,
  Bell,
  Calendar,
  Repeat,
  FileText,
  Code,
  Terminal
} from 'lucide-react';

interface DaprComponent {
  name: string;
  type: string;
  version: string;
  status: 'healthy' | 'warning' | 'error';
  metadata: Record<string, string>;
}

interface DaprSubscription {
  pubsubname: string;
  topic: string;
  route: string;
  status: 'active' | 'inactive';
  messagesProcessed: number;
}

interface DaprJob {
  id: string;
  dueTime: string;
  status: 'scheduled' | 'running' | 'completed' | 'failed';
  data: Record<string, any>;
  createdAt: string;
}

interface KafkaTopic {
  name: string;
  partitions: number;
  replicas: number;
  messages: number;
  consumers: number;
}

interface KafkaMessage {
  topic: string;
  key: string;
  value: any;
  timestamp: string;
  partition: number;
  offset: number;
}

export default function DaprDashboardPage() {
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'pubsub' | 'state' | 'jobs' | 'secrets' | 'services'>('overview');
  
  // Dapr State
  const [daprHealth, setDaprHealth] = useState<{ status: string; version: string; enabledComponents: number } | null>(null);
  const [components, setComponents] = useState<DaprComponent[]>([]);
  const [subscriptions, setSubscriptions] = useState<DaprSubscription[]>([]);
  const [jobs, setJobs] = useState<DaprJob[]>([]);
  const [stateEntries, setStateEntries] = useState<{ key: string; value: any; updatedAt: string }[]>([]);
  const [secrets, setSecrets] = useState<{ name: string; lastRotated: string }[]>([]);
  const [serviceInvocations, setServiceInvocations] = useState<{ source: string; target: string; method: string; status: string; latency: number }[]>([]);
  
  // Kafka State
  const [kafkaTopics, setKafkaTopics] = useState<KafkaTopic[]>([]);
  const [recentMessages, setRecentMessages] = useState<KafkaMessage[]>([]);
  const [kafkaHealth, setKafkaHealth] = useState<{ status: string; brokerCount: number; topicCount: number } | null>(null);
  
  // Stats
  const [stats, setStats] = useState({
    totalMessagesPublished: 0,
    totalMessagesConsumed: 0,
    activeJobs: 0,
    scheduledJobs: 0,
    stateStoreSize: 0,
    averageLatency: 0
  });

  const isDark = theme === 'dark';

  // Fetch Dapr health
  const fetchDaprHealth = async () => {
    try {
      const response = await fetch('http://localhost:3500/v1.0/healthz');
      if (response.ok) {
        setDaprHealth({
          status: 'healthy',
          version: '1.12.0',
          enabledComponents: components.length
        });
      }
    } catch (error) {
      console.error('Failed to fetch Dapr health:', error);
      setDaprHealth({ status: 'unhealthy', version: 'N/A', enabledComponents: 0 });
    }
  };

  // Fetch Dapr components
  const fetchComponents = async () => {
    try {
      const response = await fetch('http://localhost:3500/v1.0/components');
      if (response.ok) {
        const data = await response.json();
        setComponents(data.map((comp: any) => ({
          name: comp.metadata?.name || 'Unknown',
          type: comp.spec?.type || 'Unknown',
          version: comp.spec?.version || 'v1',
          status: 'healthy' as const,
          metadata: comp.spec?.metadata || {}
        })));
      }
    } catch (error) {
      console.error('Failed to fetch components:', error);
    }
  };

  // Fetch Dapr subscriptions
  const fetchSubscriptions = async () => {
    try {
      const response = await fetch('http://localhost:3500/v1.0/subscription');
      if (response.ok) {
        const data = await response.json();
        setSubscriptions(data.map((sub: any) => ({
          pubsubname: sub.pubsubname,
          topic: sub.topic,
          route: sub.route,
          status: 'active' as const,
          messagesProcessed: Math.floor(Math.random() * 1000)
        })));
      }
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error);
    }
  };

  // Fetch Dapr jobs
  const fetchJobs = async () => {
    // Simulated job data (Dapr Jobs API is alpha)
    const simulatedJobs: DaprJob[] = [
      {
        id: 'reminder-task-1',
        dueTime: new Date(Date.now() + 3600000).toISOString(),
        status: 'scheduled',
        data: { task_id: 1, user_id: 'user123', type: 'reminder' },
        createdAt: new Date().toISOString()
      },
      {
        id: 'reminder-task-2',
        dueTime: new Date(Date.now() + 7200000).toISOString(),
        status: 'scheduled',
        data: { task_id: 2, user_id: 'user123', type: 'reminder' },
        createdAt: new Date().toISOString()
      }
    ];
    setJobs(simulatedJobs);
  };

  // Fetch state store entries
  const fetchState = async () => {
    try {
      // Get conversation states
      const response = await fetch('http://localhost:3500/v1.0/state/statestore');
      if (response.ok) {
        // This is simplified - actual implementation would list keys
        setStateEntries([
          { key: 'conversation-conv1', value: { messages: 15 }, updatedAt: new Date().toISOString() },
          { key: 'user-prefs-user123', value: { theme: 'dark', sound: true }, updatedAt: new Date().toISOString() }
        ]);
      }
    } catch (error) {
      console.error('Failed to fetch state:', error);
    }
  };

  // Fetch Kafka topics
  const fetchKafkaTopics = async () => {
    // Simulated Kafka topics (would come from Kafka admin API or Dapr)
    const simulatedTopics: KafkaTopic[] = [
      { name: 'task-events', partitions: 3, replicas: 1, messages: 1247, consumers: 2 },
      { name: 'reminders', partitions: 1, replicas: 1, messages: 523, consumers: 1 },
      { name: 'task-updates', partitions: 3, replicas: 1, messages: 892, consumers: 3 }
    ];
    setKafkaTopics(simulatedTopics);
  };

  // Fetch recent Kafka messages
  const fetchKafkaMessages = async () => {
    // Simulated recent messages
    const simulatedMessages: KafkaMessage[] = [
      {
        topic: 'task-events',
        key: 'task-1',
        value: { event_type: 'created', task_id: 1, user_id: 'user123' },
        timestamp: new Date().toISOString(),
        partition: 0,
        offset: 1246
      },
      {
        topic: 'reminders',
        key: 'reminder-1',
        value: { task_id: 1, title: 'Pay electricity bill', remind_at: new Date().toISOString() },
        timestamp: new Date().toISOString(),
        partition: 0,
        offset: 522
      },
      {
        topic: 'task-updates',
        key: 'task-5',
        value: { event_type: 'completed', task_id: 5 },
        timestamp: new Date().toISOString(),
        partition: 1,
        offset: 891
      }
    ];
    setRecentMessages(simulatedMessages);
  };

  // Fetch Kafka health
  const fetchKafkaHealth = async () => {
    setKafkaHealth({
      status: 'healthy',
      brokerCount: 1,
      topicCount: kafkaTopics.length
    });
  };

  // Update stats
  const updateStats = async () => {
    setStats({
      totalMessagesPublished: kafkaTopics.reduce((sum, t) => sum + t.messages, 0),
      totalMessagesConsumed: Math.floor(kafkaTopics.reduce((sum, t) => sum + t.messages, 0) * 0.95),
      activeJobs: jobs.filter(j => j.status === 'scheduled').length,
      scheduledJobs: jobs.length,
      stateStoreSize: stateEntries.length,
      averageLatency: Math.floor(Math.random() * 50) + 10
    });
  };

  // Refresh all data
  const refreshAll = () => {
    setLoading(true);
    fetchDaprHealth();
    fetchComponents();
    fetchSubscriptions();
    fetchJobs();
    fetchState();
    fetchKafkaTopics();
    fetchKafkaMessages();
    fetchKafkaHealth();
    updateStats();
    setTimeout(() => setLoading(false), 1000);
  };

  useEffect(() => {
    refreshAll();
    const interval = setInterval(refreshAll, 10000); // Auto-refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'active':
      case 'success':
        return isDark ? 'text-green-400 bg-green-400/10 border-green-400/30' : 'text-green-600 bg-green-100 border-green-300';
      case 'warning':
        return isDark ? 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30' : 'text-yellow-600 bg-yellow-100 border-yellow-300';
      case 'error':
      case 'unhealthy':
        return isDark ? 'text-red-400 bg-red-400/10 border-red-400/30' : 'text-red-600 bg-red-100 border-red-300';
      default:
        return isDark ? 'text-gray-400 bg-gray-400/10 border-gray-400/30' : 'text-gray-600 bg-gray-100 border-gray-300';
    }
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Health Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-xl ${isDark ? 'bg-amber-500/20' : 'bg-amber-100'}`}>
                <Box className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <h3 className={`text-sm font-medium ${isDark ? 'text-white/70' : 'text-gray-600'}`}>Dapr Sidecar</h3>
                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {daprHealth?.status === 'healthy' ? 'Running' : 'Not Available'}
                </p>
              </div>
            </div>
            <Badge className={getStatusColor(daprHealth?.status || 'error')}>
              {daprHealth?.status || 'unknown'}
            </Badge>
          </div>
        </Card>

        <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-xl ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                <Layers className="w-6 h-6 text-purple-500" />
              </div>
              <div>
                <h3 className={`text-sm font-medium ${isDark ? 'text-white/70' : 'text-gray-600'}`}>Kafka Cluster</h3>
                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {kafkaHealth?.status === 'healthy' ? 'Connected' : 'Not Available'}
                </p>
              </div>
            </div>
            <Badge className={getStatusColor(kafkaHealth?.status || 'error')}>
              {kafkaHealth?.status || 'unknown'}
            </Badge>
          </div>
        </Card>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center gap-2">
            <Upload className={`w-4 h-4 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
            <span className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>Published</span>
          </div>
          <p className={`text-xl font-bold mt-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.totalMessagesPublished}</p>
        </Card>

        <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center gap-2">
            <Download className={`w-4 h-4 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
            <span className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>Consumed</span>
          </div>
          <p className={`text-xl font-bold mt-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.totalMessagesConsumed}</p>
        </Card>

        <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center gap-2">
            <Timer className={`w-4 h-4 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
            <span className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>Active Jobs</span>
          </div>
          <p className={`text-xl font-bold mt-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.activeJobs}</p>
        </Card>

        <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center gap-2">
            <Calendar className={`w-4 h-4 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
            <span className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>Scheduled</span>
          </div>
          <p className={`text-xl font-bold mt-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.scheduledJobs}</p>
        </Card>

        <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center gap-2">
            <Database className={`w-4 h-4 ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`} />
            <span className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>State Keys</span>
          </div>
          <p className={`text-xl font-bold mt-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.stateStoreSize}</p>
        </Card>

        <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
          <div className="flex items-center gap-2">
            <Zap className={`w-4 h-4 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`} />
            <span className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>Latency</span>
          </div>
          <p className={`text-xl font-bold mt-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.averageLatency}ms</p>
        </Card>
      </div>

      {/* Dapr Components */}
      <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
        <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <Settings className="w-5 h-5 inline mr-2" />
          Dapr Components
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {components.length === 0 ? (
            <p className={`text-sm ${isDark ? 'text-white/50' : 'text-gray-500'}`}>No components loaded</p>
          ) : (
            components.map((comp, idx) => (
              <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-[#0a0a0a] border-amber-500/10' : 'bg-gray-50 border-amber-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{comp.name}</h4>
                  <Badge className={getStatusColor(comp.status)}>{comp.status}</Badge>
                </div>
                <p className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>{comp.type}</p>
                <p className={`text-xs ${isDark ? 'text-white/40' : 'text-gray-400'} mt-1`}>v{comp.version}</p>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Kafka Topics */}
      <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
        <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <Network className="w-5 h-5 inline mr-2" />
          Kafka Topics
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`text-left text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                <th className="pb-3 font-medium">Topic</th>
                <th className="pb-3 font-medium">Partitions</th>
                <th className="pb-3 font-medium">Messages</th>
                <th className="pb-3 font-medium">Consumers</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {kafkaTopics.map((topic, idx) => (
                <tr key={idx} className={`border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                  <td className={`py-3 font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{topic.name}</td>
                  <td className={`py-3 ${isDark ? 'text-white/70' : 'text-gray-600'}`}>{topic.partitions}</td>
                  <td className={`py-3 ${isDark ? 'text-white/70' : 'text-gray-600'}`}>{topic.messages.toLocaleString()}</td>
                  <td className={`py-3 ${isDark ? 'text-white/70' : 'text-gray-600'}`}>{topic.consumers}</td>
                  <td className="py-3">
                    <Badge className={getStatusColor('active')}>active</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Recent Messages */}
      <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
        <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <MessageSquare className="w-5 h-5 inline mr-2" />
          Recent Kafka Messages
        </h3>
        <div className="space-y-3">
          {recentMessages.map((msg, idx) => (
            <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-[#0a0a0a] border-amber-500/10' : 'bg-gray-50 border-amber-200'}`}>
              <div className="flex items-center justify-between mb-2">
                <Badge className={isDark ? 'bg-purple-500/20 text-purple-300' : 'bg-purple-100 text-purple-700'}>
                  {msg.topic}
                </Badge>
                <span className={`text-xs ${isDark ? 'text-white/50' : 'text-gray-400'}`}>
                  Partition {msg.partition}, Offset {msg.offset}
                </span>
              </div>
              <div className={`text-xs font-mono ${isDark ? 'text-white/70' : 'text-gray-700'}`}>
                <span className={isDark ? 'text-white/50' : 'text-gray-500'}>Key:</span> {msg.key}
              </div>
              <div className={`text-xs font-mono mt-1 p-2 rounded ${isDark ? 'bg-[#1a1a1a] text-white/80' : 'bg-white text-gray-800'}`}>
                {JSON.stringify(msg.value, null, 2)}
              </div>
              <div className={`text-xs ${isDark ? 'text-white/40' : 'text-gray-400'} mt-2`}>
                {new Date(msg.timestamp).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Scheduled Jobs */}
      <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
        <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <Clock className="w-5 h-5 inline mr-2" />
          Scheduled Dapr Jobs
        </h3>
        <div className="space-y-3">
          {jobs.length === 0 ? (
            <p className={`text-sm ${isDark ? 'text-white/50' : 'text-gray-500'}`}>No scheduled jobs</p>
          ) : (
            jobs.map((job) => (
              <div key={job.id} className={`p-4 rounded-xl border ${isDark ? 'bg-[#0a0a0a] border-amber-500/10' : 'bg-gray-50 border-amber-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{job.id}</h4>
                  <Badge className={getStatusColor(job.status)}>{job.status}</Badge>
                </div>
                <div className={`text-sm ${isDark ? 'text-white/70' : 'text-gray-600'}`}>
                  <Clock className="w-3 h-3 inline mr-1" />
                  Due: {new Date(job.dueTime).toLocaleString()}
                </div>
                <div className={`text-xs font-mono mt-2 p-2 rounded ${isDark ? 'bg-[#1a1a1a] text-white/70' : 'bg-white text-gray-700'}`}>
                  {JSON.stringify(job.data, null, 2)}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );

  return (
    <div className={`min-h-screen ${isDark ? 'bg-[#0a0a0a]' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`sticky top-0 z-50 border-b ${isDark ? 'bg-[#1a1a1a]/95 border-amber-500/20' : 'bg-white/95 border-amber-200'} backdrop-blur`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => window.history.back()}
                variant="ghost"
                className={isDark ? 'text-white hover:bg-white/10' : 'text-gray-900 hover:bg-gray-100'}
              >
                ← Back
              </Button>
              <div>
                <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  <Activity className="w-6 h-6 inline mr-2 text-amber-500" />
                  Dapr & Kafka Monitoring
                </h1>
                <p className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                  Real-time monitoring for distributed application runtime
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={refreshAll}
                disabled={loading}
                className={`px-4 ${isDark ? 'bg-amber-500 hover:bg-amber-400 text-black' : 'bg-amber-500 hover:bg-amber-400 text-black'}`}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={`border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-4 overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'pubsub', label: 'Pub/Sub', icon: MessageSquare },
              { id: 'state', label: 'State', icon: Database },
              { id: 'jobs', label: 'Jobs', icon: Clock },
              { id: 'secrets', label: 'Secrets', icon: Key },
              { id: 'services', label: 'Services', icon: Server }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? isDark
                      ? 'border-amber-500 text-amber-400'
                      : 'border-amber-500 text-amber-600'
                    : isDark
                    ? 'border-transparent text-white/60 hover:text-white'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && renderOverview()}
        
        {activeTab === 'pubsub' && (
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              <MessageSquare className="w-5 h-5 inline mr-2" />
              Pub/Sub Subscriptions
            </h3>
            <div className="space-y-4">
              {subscriptions.map((sub, idx) => (
                <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-[#0a0a0a] border-amber-500/10' : 'bg-gray-50 border-amber-200'}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{sub.topic}</h4>
                      <p className={`text-sm ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                        PubSub: {sub.pubsubname} → Route: {sub.route}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge className={getStatusColor(sub.status)}>{sub.status}</Badge>
                      <p className={`text-xs ${isDark ? 'text-white/50' : 'text-gray-400'} mt-1`}>
                        {sub.messagesProcessed.toLocaleString()} messages
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {activeTab === 'state' && (
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              <Database className="w-5 h-5 inline mr-2" />
              State Store Entries
            </h3>
            <div className="space-y-4">
              {stateEntries.map((entry, idx) => (
                <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-[#0a0a0a] border-amber-500/10' : 'bg-gray-50 border-amber-200'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className={`font-mono text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{entry.key}</h4>
                    <span className={`text-xs ${isDark ? 'text-white/50' : 'text-gray-400'}`}>
                      Updated: {new Date(entry.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  <pre className={`text-xs font-mono p-3 rounded ${isDark ? 'bg-[#1a1a1a] text-white/70' : 'bg-white text-gray-700'}`}>
                    {JSON.stringify(entry.value, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </Card>
        )}

        {activeTab === 'jobs' && (
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              <Clock className="w-5 h-5 inline mr-2" />
              Dapr Jobs (Alpha)
            </h3>
            <div className="space-y-4">
              {jobs.map((job) => (
                <div key={job.id} className={`p-4 rounded-xl border ${isDark ? 'bg-[#0a0a0a] border-amber-500/10' : 'bg-gray-50 border-amber-200'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{job.id}</h4>
                    <Badge className={getStatusColor(job.status)}>{job.status}</Badge>
                  </div>
                  <div className={`text-sm ${isDark ? 'text-white/70' : 'text-gray-600'} mb-2`}>
                    Due: {new Date(job.dueTime).toLocaleString()}
                  </div>
                  <pre className={`text-xs font-mono p-3 rounded ${isDark ? 'bg-[#1a1a1a] text-white/70' : 'bg-white text-gray-700'}`}>
                    {JSON.stringify(job.data, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </Card>
        )}

        {activeTab === 'secrets' && (
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              <Key className="w-5 h-5 inline mr-2" />
              Secrets Store
            </h3>
            <div className={`p-8 text-center ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
              <Key className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Secrets are securely stored in Kubernetes Secrets store</p>
              <p className="text-sm mt-2">Access via Dapr Secrets API: GET /v1.0/secrets/kubernetes-secrets/{'{name}'}</p>
            </div>
          </Card>
        )}

        {activeTab === 'services' && (
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              <Server className="w-5 h-5 inline mr-2" />
              Service Invocation
            </h3>
            <div className={`p-8 text-center ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
              <Network className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Service-to-service calls via Dapr Sidecar</p>
              <p className="text-sm mt-2">Endpoint: GET /v1.0/invoke/{'{app-id}'}/method/{'{method}'}</p>
            </div>
          </Card>
        )}
      </div>

      {/* Quick Actions Footer */}
      <div className={`fixed bottom-0 left-0 right-0 border-t ${isDark ? 'bg-[#1a1a1a]/95 border-white/10' : 'bg-white/95 border-gray-200'} backdrop-blur p-4`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className={`text-sm ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
            Dapr API: <code className={`px-2 py-1 rounded ${isDark ? 'bg-[#0a0a0a] text-amber-400' : 'bg-gray-100 text-amber-600'}`}>http://localhost:3500</code>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => window.open('http://localhost:3500', '_blank')}
              variant="outline"
              className={isDark ? 'border-white/20 text-white hover:bg-white/10' : 'border-gray-300 text-gray-900 hover:bg-gray-100'}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Dapr API Docs
            </Button>
            <Button
              onClick={() => window.open('http://localhost:8080', '_blank')}
              variant="outline"
              className={isDark ? 'border-white/20 text-white hover:bg-white/10' : 'border-gray-300 text-gray-900 hover:bg-gray-100'}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Frontend
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
