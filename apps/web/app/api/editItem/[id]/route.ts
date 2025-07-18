import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';

import { extractTokenFromReq } from '@/infrastructure/http/nextJS';

// Use the new Next.js 13+ App Router format
export const runtime = 'nodejs';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
    try {
        // Directly use Next 13 formData API
        const data = await req.formData();

        // Create a new FormData instance for axios
        const formData = new FormData();
        for (const [key, value] of data.entries()) {
            formData.append(key, value);
        }

        const authToken = extractTokenFromReq(req);

        const response = await axios({
            method: 'patch',
            url: `${process.env.NEXT_PUBLIC_API_URL}/items/${params.id}`,
            data: formData,
            withCredentials: true,
            headers: {
                myToken: authToken,
            },
        });

        return NextResponse.json(response.data, { status: response.status });
    } catch (error) {
        console.error('Error in route handler:', error);
         return NextResponse.json({ error: 'Error forwarding request' }, { status: 500 });
    }
}