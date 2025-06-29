// app/api/authenticate/route.ts
import cookie from 'cookie';
import { NextRequest, NextResponse } from 'next/server';

import { loginGoogle } from '@/apps/web/services/users.service';

export async function POST(request: NextRequest) {
    try {
        const { token } = await request.json();

        // Call your external API to verify the token
        const { token: apiToken } = await loginGoogle({ token });

        // Create response
        const response = NextResponse.json({ success: true });

        // Set the token as a cookie
        response.cookies.set('authToken', apiToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV !== 'development',
            maxAge: 60 * 60 * 24 * 7, // 1 week
            sameSite: 'strict',
            path: '/',
        });

        return response;
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
