import { NextRequest } from 'next/server';
import { z } from "zod";
import { getDataSource } from '@/lib/db';
// import { Item } from '@/lib/entities';
// import { getClientLastMutationID } from '@/lib/replicache-server';
// import { ReplicacheSpace } from '@/lib/replicache-entities';

export const runtime = 'nodejs';

const PullBodySchema = z.object({
  clientID: z.string().optional(),
  clientGroupID: z.string().optional(),
  cookie: z.number().int().nonnegative().nullable(), // last seen global version
});

export async function POST(req: NextRequest) {
  // const ds = await getDataSource();
  const json = await req.json();
  // console.log('Pull request body:', json);
  const body = PullBodySchema.parse(json);
  const clientID = body.clientID ?? body.clientGroupID;
  if (!clientID) return new Response('Missing clientID/clientGroupID', { status: 400 });

  const fromVersion = body.cookie ?? 0;

  // // Current global version
  // const space = await ds.getRepository(ReplicacheSpace).findOneOrFail({ where: { id: 1 } });
  // const currentVersion = Number(space.version);

  // // Gather changed rows since cookie
  // const changed = await ds
  //   .getRepository(Item)
  //   .createQueryBuilder('i')
  //   .where('i.version > :v', { v: fromVersion })
  //   .getMany();

  // // Build patch
  // type PatchOp =
  //   | { op: 'put'; key: string; value: { id: string; name: string; updatedAt: number } }
  //   | { op: 'del'; key: string };
  // const patch: PatchOp[] = [];

  // for (const row of changed) {
  //   const key = `item/${row.id}`;
  //   if (row.deleted) {
  //     patch.push({ op: 'del', key });
  //   } else {
  //     patch.push({ op: 'put', key, value: { id: row.id, name: row.name, updatedAt: Number(row.updatedAt) } });
  //   }
  // }

  // const lastMutationID = await getClientLastMutationID(ds, clientID);

  // Minimal pull response shape (compatible with classic Replicache pull)
  return Response.json({
    // lastMutationID,
    // cookie: currentVersion,
    // patch,
  });
}
