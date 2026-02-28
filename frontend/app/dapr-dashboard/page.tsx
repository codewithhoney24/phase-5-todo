'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DaprDashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to official Dapr Dashboard
    window.open('http://localhost:8080', '_blank');
    router.push('/dashboard');
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-500/10 to-orange-500/10">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500 mx-auto"></div>
        <h1 className="text-2xl font-bold">Redirecting to Official Dapr Dashboard...</h1>
        <p className="text-sm opacity-70">Opening http://localhost:8080 in new tab</p>
        <p className="text-xs opacity-50">If not redirected, <a href="http://localhost:8080" className="underline text-amber-500">click here</a></p>
      </div>
    </div>
  );
}
