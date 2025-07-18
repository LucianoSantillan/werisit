import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';

import { extractTokenFromReq } from '@/infrastructure/http/nextJS';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(req: NextRequest) {
    try {
        const authToken = extractTokenFromReq(req);
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Extract the `id` from the route path
        const id = req.nextUrl.pathname.split('/').pop();
        if (!id) {
            return NextResponse.json({ error: 'Missing ID parameter' }, { status: 400 });
        }

        const response = await axios.get(`${API_URL}/items/${id}`, {
            withCredentials: true,
            headers: { myToken: authToken },
        });

        return NextResponse.json(response.data, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}