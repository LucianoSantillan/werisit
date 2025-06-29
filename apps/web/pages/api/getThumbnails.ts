// pages/api/authenticate.ts
import axios from 'axios';
import type { NextApiRequest, NextApiResponse } from 'next';

import { DEPRECATEDextractTokenFromReq } from '@/apps/web/utils/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    try {
        const authToken = DEPRECATEDextractTokenFromReq(req)
        if (!authToken) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { itemsId } = req.body as { itemsId: number[] };

        const response = await axios.post(`${API_URL}/items/images`, { itemsId }, { withCredentials: true, headers: { myToken: authToken } });
        return res.status(200).send(response.data)
    }
    catch (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}