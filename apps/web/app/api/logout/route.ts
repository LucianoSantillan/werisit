// app/api/logout/route.ts
import { verify } from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        // Get auth token from cookies
        const cookieStore = cookies();
        const token = cookieStore.get('authToken')?.value;
        
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Verify the token before logging out
        verify(token, process.env.JWT_SECRET as string);

        // Create response
        const response = NextResponse.json({ success: true });

        // Clear the auth cookie by setting it to empty with maxAge: 0
        response.cookies.set('authToken', '', {
            httpOnly: true,
            secure: process.env.NODE_ENV !== 'development',
            maxAge: 0,
            sameSite: 'strict',
            path: '/',
        });

        return response;
    } catch (error) {
        console.error('Logout error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
