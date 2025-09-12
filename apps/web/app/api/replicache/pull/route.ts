import { NextRequest, NextResponse } from 'next/server';
import { z } from "zod";
import axios from 'axios';

export const runtime = 'nodejs';

const PullBodySchema = z.object({
  clientID: z.string().optional(),
  clientGroupID: z.string().optional(),
  cookie: z.number().int().nonnegative().nullable(), // last seen global version
});

type PullBody = {
  clientGroupID?: string;
  clientID?: string;
  cookie: number | null;
};

export async function POST(req: NextRequest) {
  const json = await req.json();
  console.log('Pull request body:', json);
  const body = PullBodySchema.parse(json) as PullBody;
  
  const clientID = body.clientID ?? body.clientGroupID;
  if (!clientID) return new Response('Missing clientID/clientGroupID', { status: 400 });

  try {
    const response = await axios.post(`http://localhost:3001/items/replicache/pull`, body, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    console.error('Pull request failed:', error);
    
    // Fallback response if backend is not available
    return Response.json({
      lastMutationID: 0,
      cookie: 1,
      patch: [],
    });
  }
}
