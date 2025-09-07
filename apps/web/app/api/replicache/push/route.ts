// app/api/replicache/push/route.ts
export const runtime = 'nodejs';
import {NextRequest, NextResponse
    // , NextResponse
} from 'next/server';
// import {getDS} from '@/lib/ds';
// import {Item, ReplicacheClient, GlobalVersion} from '@/lib/entities';
import axios from 'axios';
const API_URL = process.env.NEXT_PUBLIC_API_URL;

type PushBody = {
  clientGroupID: string;
  mutations: Array<{clientID: string; id: number; name: string; args: any;}>;
};

export async function POST(req: NextRequest) {
  const body = (await req.json()) as PushBody;
  console.log('Push request body:', body);
 const response = await axios.post(`http://localhost:3001/items/replicache/push`, body, {
    //   withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
        // myToken: authToken,
      },
    });
     return NextResponse.json(JSON.stringify(response.data), {status: response.status})
}
