import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';

import { extractTokenFromReq } from '@/infrastructure/http/nextJS';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const POST = async (req: NextRequest) => {
  try {
    const data = await req.formData();
    const formData = new FormData();
    for (const [key, value] of data.entries()) {
      formData.append(key, value);
    }

    const authToken = extractTokenFromReq(req);

    const response = await axios.post(`${API_URL}/items`, formData, {
      withCredentials: true,
      headers: {
        'Content-Type': 'multipart/form-data',
        myToken: authToken,
      },
    });

    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    console.error('Error handling request:', error);
    return NextResponse.json({ error: 'Error forwarding request' }, { status: 500 });
  }
};