import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { name, email, password } = await request.json();

    // Validation
    if (!name || !email || !password) {
      return NextResponse.json(
        { message: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Forward the request to the backend
    const backendResponse = await fetch(`${process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001'}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        email,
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
          { message: 'Signup failed with non-JSON response from backend' },
          { status: backendResponse.status }
        );
      }
      return NextResponse.json(
        { message: errorData.detail || 'Signup failed' },
        { status: backendResponse.status }
      );
    }

    const data = await backendResponse.json();
    
    // Set session cookie if needed
    const response = NextResponse.json(data, { status: 201 });
    
    return response;
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
