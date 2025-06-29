// pages/api/authenticate.ts
import type { NextApiRequest, NextApiResponse } from 'next';

import { getItems } from '@/apps/web/services/items.service';
import { DEPRECATEDextractTokenFromReq } from '@/apps/web/utils/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    console.log('API URL:', API_URL);
    try {
        const authToken = DEPRECATEDextractTokenFromReq(req);
        if (!authToken) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { page, boxId, filterText } = req.query as { page: string, boxId: string, filterText: string };

        const data = await getItems({ boxId, filterText, page: parseInt(page) }, authToken);
        return res.status(200).send(data);
    } catch (error) {
        console.error('Error fetching items:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}