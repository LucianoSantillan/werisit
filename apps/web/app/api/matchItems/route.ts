import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';

import { extractTokenFromReq } from '@/infrastructure/http/nextJS';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function POST(request: NextRequest) {
  try {
    const authToken = extractTokenFromReq(request);

    const body = await request.json();

    const response = await axios.post(`${API_URL}/items/match-items`, body, {
      headers: {
        'Content-Type': 'application/json',
        myToken: authToken,
      },
    });

    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    console.error('Error forwarding request:', error);
    return NextResponse.json({ error: 'Error forwarding request' }, { status: 500 });
  }
}
