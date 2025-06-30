// app/api/items/[itemId]/route.ts
import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function DELETE(
    request: NextRequest,
    { params }: { params: { itemId: string } }
) {
    try {
        const { itemId } = params;
        
        // Get auth token from cookies
        const cookieStore = cookies();
        const authToken = cookieStore.get('authToken')?.value;
        
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const response = await axios.delete(`${API_URL}/items/${itemId}`, {
            withCredentials: true,
            headers: { myToken: authToken }
        });

        return NextResponse.json(response.data);
    } catch (error) {
        console.error('Delete item error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
