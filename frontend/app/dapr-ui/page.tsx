'use client';
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/contexts/ThemeContext';
import { 
  Box, 
  Activity, 
  Server, 
  Database, 
  MessageSquare, 
  Clock, 
  Key, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle,
  ExternalLink,
  Cpu,
  Layers,
  Settings,
  Zap,
  ArrowLeft
} from 'lucide-react';

interface DaprComponent {
  name: string;
  type: string;
  version: string;
  status: 'healthy' | 'warning' | 'error';
}

interface DaprSubscription {
  pubsubname: string;
  topic: string;
  route: string;
  status: 'active' | 'inactive';
}

export default function DaprUIPage() {
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [daprHealth, setDaprHealth] = useState<{ status: string; version: string } | null>(null);
  const [components, setComponents] = useState<DaprComponent[]>([]);
  const [subscriptions, setSubscriptions] = useState<DaprSubscription[]>([]);
  const [metadata, setMetadata] = useState<any>(null);

  const isDark = theme === 'dark';

  // Fetch Dapr Health
  const fetchDaprHealth = async () => {
    try {
      const response = await fetch('http://localhost:3500/v1.0/healthz');
      if (response.ok) {
        setDaprHealth({
          status: 'healthy',
          version: '1.12.0'
        });
      } else {
        setDaprHealth({ status: 'unhealthy', version: 'N/A' });
      }
    } catch (error) {
      console.error('Failed to fetch Dapr health:', error);
      setDaprHealth({ status: 'unreachable', version: 'N/A' });
    }
  };

  // Fetch Dapr Components
  const fetchComponents = async () => {
    try {
      const response = await fetch('http://localhost:3500/v1.0/components');
      if (response.ok) {
        const data = await response.json();
        setComponents(data.map((comp: any) => ({
          name: comp.metadata?.name || 'Unknown',
          type: comp.spec?.type || 'Unknown',
          version: comp.spec?.version || 'v1',
          status: 'healthy' as const
        })));
      }
    } catch (error) {
      console.error('Failed to fetch components:', error);
    }
  };

  // Fetch Dapr Subscriptions
  const fetchSubscriptions = async () => {
    try {
      const response = await fetch('http://localhost:3500/v1.0/subscription');
      if (response.ok) {
        const data = await response.json();
        setSubscriptions(data.map((sub: any) => ({
          pubsubname: sub.pubsubname,
          topic: sub.topic,
          route: sub.route,
          status: 'active' as const
        })));
      }
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error);
    }
  };

  // Fetch Dapr Metadata
  const fetchMetadata = async () => {
    try {
      const response = await fetch('http://localhost:3500/v1.0/metadata');
      if (response.ok) {
        const data = await response.json();
        setMetadata(data);
      }
    } catch (error) {
      console.error('Failed to fetch metadata:', error);
    }
  };

  const refreshAll = () => {
    setLoading(true);
    fetchDaprHealth();
    fetchComponents();
    fetchSubscriptions();
    fetchMetadata();
    setTimeout(() => setLoading(false), 500);
  };

  useEffect(() => {
    refreshAll();
    const interval = setInterval(refreshAll, 5000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'active':
        return isDark ? 'text-green-400 bg-green-400/10 border-green-400/30' : 'text-green-600 bg-green-100 border-green-300';
      case 'warning':
        return isDark ? 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30' : 'text-yellow-600 bg-yellow-100 border-yellow-300';
      case 'error':
      case 'unhealthy':
      case 'unreachable':
        return isDark ? 'text-red-400 bg-red-400/10 border-red-400/30' : 'text-red-600 bg-red-100 border-red-300';
      default:
        return isDark ? 'text-gray-400 bg-gray-400/10 border-gray-400/30' : 'text-gray-600 bg-gray-100 border-gray-300';
    }
  };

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
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${isDark ? 'bg-amber-500/20' : 'bg-amber-100'}`}>
                  <Box className="w-6 h-6 text-amber-500" />
                </div>
                <div>
                  <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Dapr Dashboard
                  </h1>
                  <p className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                    Distributed Application Runtime
                  </p>
                </div>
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

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Health Status */}
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl ${isDark ? 'bg-amber-500/20' : 'bg-amber-100'}`}>
                  <Activity className="w-6 h-6 text-amber-500" />
                </div>
                <div>
                  <h3 className={`text-sm font-medium ${isDark ? 'text-white/70' : 'text-gray-600'}`}>Dapr Sidecar Status</h3>
                  <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {daprHealth?.status === 'healthy' ? 'Running' : daprHealth?.status === 'unreachable' ? 'Not Running' : 'Error'}
                  </p>
                </div>
              </div>
              <Badge className={getStatusColor(daprHealth?.status || 'error')}>
                {daprHealth?.status || 'unknown'}
              </Badge>
            </div>
          </Card>

          {/* Quick Start Guide */}
          {daprHealth?.status === 'unreachable' && (
            <Card className={`p-6 border-2 ${isDark ? 'bg-red-500/10 border-red-500/30' : 'bg-red-50 border-red-300'}`}>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className={`font-bold ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                    Dapr Sidecar Not Running
                  </h3>
                  <p className={`text-sm mt-2 ${isDark ? 'text-red-200' : 'text-red-600'}`}>
                    Start Dapr sidecar to see the dashboard:
                  </p>
                  <div className={`mt-3 p-3 rounded-lg font-mono text-xs ${isDark ? 'bg-black/30 text-red-200' : 'bg-white text-red-700'}`}>
                    dapr run --app-id finance-todo --app-port 8000 -- uvicorn main:app
                  </div>
                  <p className={`text-xs mt-2 ${isDark ? 'text-red-300' : 'text-red-600'}`}>
                    Or run with Docker Compose: <code className="font-mono">docker-compose up</code>
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Components Grid */}
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              <Settings className="w-5 h-5 inline mr-2" />
              Dapr Components
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {components.length === 0 ? (
                <div className={`col-span-full text-center py-8 ${isDark ? 'text-white/50' : 'text-gray-500'}`}>
                  <Settings className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>No components loaded</p>
                  <p className="text-xs mt-1">Make sure Dapr components are configured</p>
                </div>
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

          {/* Pub/Sub Subscriptions */}
          <Card className={`p-6 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
            <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              <MessageSquare className="w-5 h-5 inline mr-2" />
              Pub/Sub Subscriptions
            </h3>
            <div className="space-y-3">
              {subscriptions.length === 0 ? (
                <div className={`text-center py-8 ${isDark ? 'text-white/50' : 'text-gray-500'}`}>
                  <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>No subscriptions found</p>
                </div>
              ) : (
                subscriptions.map((sub, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-[#0a0a0a] border-amber-500/10' : 'bg-gray-50 border-amber-200'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{sub.topic}</h4>
                        <p className={`text-sm ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                          PubSub: <span className="font-mono">{sub.pubsubname}</span> → Route: <span className="font-mono">{sub.route}</span>
                        </p>
                      </div>
                      <Badge className={getStatusColor(sub.status)}>{sub.status}</Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
              <div className="flex items-start gap-3">
                <Database className={`w-5 h-5 mt-0.5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                <div>
                  <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>State Management</h4>
                  <p className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                    Dapr State API provides conversation state storage
                  </p>
                  <code className={`text-xs font-mono mt-2 block ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                    POST /v1.0/state/statestore
                  </code>
                </div>
              </div>
            </Card>

            <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
              <div className="flex items-start gap-3">
                <Clock className={`w-5 h-5 mt-0.5 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                <div>
                  <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>Jobs API (Alpha)</h4>
                  <p className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                    Schedule reminders at exact times
                  </p>
                  <code className={`text-xs font-mono mt-2 block ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                    POST /v1.0-alpha1/jobs/{'{id}'}
                  </code>
                </div>
              </div>
            </Card>

            <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
              <div className="flex items-start gap-3">
                <Key className={`w-5 h-5 mt-0.5 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                <div>
                  <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>Secrets Management</h4>
                  <p className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                    Secure credential storage in Kubernetes
                  </p>
                  <code className={`text-xs font-mono mt-2 block ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                    GET /v1.0/secrets/kubernetes-secrets/{'{name}'}
                  </code>
                </div>
              </div>
            </Card>

            <Card className={`p-4 ${isDark ? 'bg-[#1a1a1a] border-amber-500/20' : 'bg-white border-amber-200'}`}>
              <div className="flex items-start gap-3">
                <Zap className={`w-5 h-5 mt-0.5 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
                <div>
                  <h4 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>Service Invocation</h4>
                  <p className={`text-xs ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
                    Service-to-service calls with retries
                  </p>
                  <code className={`text-xs font-mono mt-2 block ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                    GET /v1.0/invoke/{'{app}'}/method/{'{method}'}
                  </code>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={`fixed bottom-0 left-0 right-0 border-t ${isDark ? 'bg-[#1a1a1a]/95 border-white/10' : 'bg-white/95 border-gray-200'} backdrop-blur p-4`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className={`text-sm ${isDark ? 'text-white/60' : 'text-gray-500'}`}>
            Dapr API: <code className={`px-2 py-1 rounded ${isDark ? 'bg-[#0a0a0a] text-amber-400' : 'bg-gray-100 text-amber-600'}`}>http://localhost:3500</code>
          </div>
          <Button
            onClick={() => window.open('https://docs.dapr.io/', '_blank')}
            variant="outline"
            className={isDark ? 'border-white/20 text-white hover:bg-white/10' : 'border-gray-300 text-gray-900 hover:bg-gray-100'}
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Dapr Docs
          </Button>
        </div>
      </div>
    </div>
  );
}
