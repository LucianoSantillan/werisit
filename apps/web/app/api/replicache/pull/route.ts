import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';
import { z } from "zod";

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
  const body = PullBodySchema.parse(json) as PullBody;

  const clientID = body.clientID ?? body.clientGroupID;
  if (!clientID) return new Response('Missing clientID/clientGroupID', { status: 400 });

  try {
    const response = await axios.post(`http://localhost:3001/items/replicache/pull`, body, {
      headers: {
        'Content-Type': 'application/json',
      },
    });


    const response2 = {
      lastMutationIDChanges: {},
      cookie: response.data.cookie,
      patch: response.data.patch,
    }
    return NextResponse.json(response2, { status: response.status });
  } catch (error) {

    // Fallback response if backend is not available
    return Response.json({
      lastMutationIDChanges: {},
      cookie: 1,
      patch: [],
    });
  }
}
