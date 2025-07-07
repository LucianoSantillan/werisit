// app/api/items/[itemId]/images/route.ts
import axios from 'axios';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(
    request: NextRequest,
    { params }: { params: { itemId: string } }
) {
    try {
        // Get auth token from cookies
        const cookieStore = cookies();
        const authToken = cookieStore.get('authToken')?.value;
        
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { itemId } = params;

        const response = await axios.get(`${API_URL}/items/${itemId}/images`, {
            withCredentials: true,
            headers: { myToken: authToken }
        });

        return NextResponse.json(response.data);
    } catch (error) {
        console.error('Get item images error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
