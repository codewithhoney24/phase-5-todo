'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function KafkaDashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to official Redpanda Console
    window.open('http://localhost:8081', '_blank');
    router.push('/dashboard');
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-500/10 to-blue-500/10">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
        <h1 className="text-2xl font-bold">Redirecting to Official Redpanda Console...</h1>
        <p className="text-sm opacity-70">Opening http://localhost:8081 in new tab</p>
        <p className="text-xs opacity-50">If not redirected, <a href="http://localhost:8081" className="underline text-purple-500">click here</a></p>
      </div>
    </div>
  );
}
