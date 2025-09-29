// app/api/replicache/push/route.ts
export const runtime = 'nodejs';
import axios from 'axios';
import {NextRequest, NextResponse
    // , NextResponse
} from 'next/server';
// import {getDS} from '@/lib/ds';
// import {Item, ReplicacheClient, GlobalVersion} from '@/lib/entities';

type PushBody = {
  clientGroupID: string;
  mutations: Array<{clientID: string; id: number; name: string; args: any;}>;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PushBody;
    const response = await axios.post(`http://localhost:3001/items/replicache/push`, body, {
      //   withCredentials: true,
        headers: {
          'Content-Type': 'application/json',
          // myToken: authToken,
        },
      });
       return NextResponse.json(JSON.stringify(response.data), {status: response.status})
  } catch (error) {
    console.error('Error in push route');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
