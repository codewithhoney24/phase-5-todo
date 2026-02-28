import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    // Validation
    if (!email || !password) {
      return NextResponse.json(
        { message: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Forward the request to the backend
    const backendResponse = await fetch(`${process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001'}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: email, // Backend expects 'username' field
        password
      }),
    });

    if (!backendResponse.ok) {
      // Try to parse as JSON, but handle non-JSON responses gracefully
      let errorData;
      try {
        errorData = await backendResponse.json();
      } catch (e) {
        // If response is not JSON, return a generic error
        return NextResponse.json(
          { message: 'Login failed with non-JSON response from backend' },
          { status: backendResponse.status }
        );
      }
      return NextResponse.json(
        { message: errorData.detail || 'Login failed' },
        { status: backendResponse.status }
      );
    }

    const data = await backendResponse.json();
    
    // Set session cookie if needed
    const response = NextResponse.json(data, { status: 200 });
    
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
