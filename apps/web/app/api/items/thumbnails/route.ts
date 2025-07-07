// app/api/items/thumbnails/route.ts
import axios from 'axios';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function POST(request: NextRequest) {
    try {
        // Get auth token from cookies
        const cookieStore = cookies();
        const authToken = cookieStore.get('authToken')?.value;
        
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { itemsId } = await request.json() as { itemsId: number[] };

        const response = await axios.post(`${API_URL}/items/images`, 
            { itemsId }, 
            { 
                withCredentials: true, 
                headers: { myToken: authToken } 
            }
        );

        return NextResponse.json(response.data);
    } catch (error) {
        console.error('Get thumbnails error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
