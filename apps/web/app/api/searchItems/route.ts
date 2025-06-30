import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';

import { extractTokenFromReq } from '@/apps/web/utils/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function POST(request: NextRequest) {
    try {
        const authToken = extractTokenFromReq(request);
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const page = searchParams.get('page') || '';
        const filterText = searchParams.get('filterText') || '';

        let url = `${API_URL}/items/search?page=${page}`;

        if (filterText) {
            url += `&filterText=${encodeURIComponent(filterText)}`;
        }

        const response = await axios.post(url, {}, { 
            withCredentials: true, 
            headers: { myToken: authToken } 
        });
        
        return NextResponse.json(response.data, { status: 200 });
    } catch (error) {
        console.error('Error in searchItems:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
