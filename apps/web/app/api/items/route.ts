// app/api/items/route.ts
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

import { getItems } from '@/app/api/items.service';


export async function GET(request: NextRequest) {
    const API_URL = process.env.NEXT_PUBLIC_API_URL;
    // console.log('API URL:', API_URL);

    try {
        // Get auth token from cookies
        // const cookieStore = cookies();
        // const authToken = cookieStore.get('authToken')?.value;

        // if (!authToken) {
        //     console.warn('No auth token found in cookies');
        //     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        // }

        // Extract query parameters from the URL
        const { searchParams } = new URL(request.url);
        const page = searchParams.get('page') || '';
        const boxId = searchParams.get('boxId') || '';
        const filterText = searchParams.get('filterText') || '';

        const data = await getItems({
            boxId,
            filterText,
            page: parseInt(page) || 1
        }
            // , authToken
        );

        return NextResponse.json(data);
    } catch (error) {
        console.error('Error fetching items:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
