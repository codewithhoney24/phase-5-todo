'use client';

import { useState, useEffect } from 'react';

// Helper function to decode JWT token
function parseJwt(token: string) {
  try {
    // Split the token into its parts
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.error('Invalid JWT token format');
      return null;
    }

    // Get the payload (second part)
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    
    // Decode the base64 string
    // Using a safer approach that works in browsers
    if (typeof window !== 'undefined' && typeof window.atob === 'function') {
      // Browser environment
      const binaryString = window.atob(base64);

      // Convert binary string to JSON
      const jsonPayload = decodeURIComponent(
        binaryString
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );

      return JSON.parse(jsonPayload);
    } else {
      // If not in browser environment, return null
      return null;
    }
  } catch (e) {
    console.error('Error decoding JWT token:', e);
    return null;
  }
}

interface SessionData {
  user: {
    id: string;
    name: string;
    email: string;
  };
  expiresAt: string;
}

interface UseAuthReturn {
  session: SessionData | null;
  isPending: boolean;
  signIn: (credentials: { username: string; password: string }) => Promise<{ success: boolean; token?: string }>;
  signOut: () => void;
}

export const useAuth = (): UseAuthReturn => {
  const [session, setSession] = useState<SessionData | null>(null);
  const [isPending, setIsPending] = useState<boolean>(true);

  // Initialize session on mount
  useEffect(() => {
    const initializeSession = () => {
      try {
        // Check for auth-token first (our primary format)
        let token = localStorage.getItem('auth-token');

        // If not found, check for token (ChatKitContext format)
        if (!token) {
          token = localStorage.getItem('token');
        }

        const isLoggedIn = !!token;

        if (isLoggedIn && token) {
          const decodedToken = parseJwt(token);

          if (decodedToken) {
            setSession({
              user: {
                id: decodedToken.sub || 'unknown-user',
                name: decodedToken.name || 'Current User',
                email: decodedToken.email || 'user@example.com',
              },
              expiresAt: new Date(decodedToken.exp * 1000).toISOString(),
            });
          }
        }
      } catch (error) {
        console.error('Error initializing session:', error);
      } finally {
        setIsPending(false);
      }
    };

    // Only run in browser environment
    if (typeof window !== 'undefined') {
      initializeSession();
    }
  }, []);

  const signIn = async (credentials: { username: string; password: string }) => {
    try {
      // Try to call the backend first
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001'}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: credentials.username,
          password: credentials.password,
        }),
      });

      if (!response.ok) {
        throw new Error(`Login failed: ${response.status}`);
      }

      const data = await response.json();

      if (data.access_token) {
        // Store in both formats for compatibility with ChatKitContext
        localStorage.setItem('auth-token', data.access_token);
        localStorage.setItem('token', data.access_token); // For ChatKitContext compatibility
        localStorage.setItem('userId', credentials.username); // For ChatKitContext compatibility

        // Update session state
        const decodedToken = parseJwt(data.access_token);
        if (decodedToken) {
          setSession({
            user: {
              id: decodedToken.sub || credentials.username || 'unknown-user',
              name: decodedToken.name || credentials.username || 'Current User',
              email: decodedToken.email || 'user@example.com',
            },
            expiresAt: new Date(decodedToken.exp * 1000).toISOString(),
          });
        }

        return { success: true, token: data.access_token };
      } else {
        throw new Error('No token received from login');
      }
    } catch (error) {
      console.warn('Backend login failed, falling back to mock service:', error);
      
      // Fallback to mock service if backend is not available
      try {
        const { mockAuthService } = await import('@/utils/mockAuth');
        const data = await mockAuthService.login(credentials);
        
        if (data.access_token) {
          // Store in both formats for compatibility with ChatKitContext
          localStorage.setItem('auth-token', data.access_token);
          localStorage.setItem('token', data.access_token); // For ChatKitContext compatibility
          localStorage.setItem('userId', credentials.username); // For ChatKitContext compatibility

          // Update session state
          const decodedToken = parseJwt(data.access_token);
          if (decodedToken) {
            setSession({
              user: {
                id: decodedToken.sub || credentials.username || 'unknown-user',
                name: decodedToken.name || credentials.username || 'Current User',
                email: decodedToken.email || 'user@example.com',
              },
              expiresAt: new Date(decodedToken.exp * 1000).toISOString(),
            });
          }

          return { success: true, token: data.access_token };
        } else {
          throw new Error('No token received from mock login');
        }
      } catch (mockError) {
        console.error('Both backend and mock login failed:', mockError);
        return { success: false };
      }
    }
  };

  const signOut = () => {
    localStorage.removeItem('auth-token');
    localStorage.removeItem('token'); // Also remove token for ChatKitContext
    localStorage.removeItem('userId'); // Also remove userId for ChatKitContext
    setSession(null);
  };

  return { session, isPending, signIn, signOut };
};

// Export a helper function to check if user is authenticated
export const isAuthenticated = (): boolean => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth-token');
    return !!token;
  }
  return false;
};