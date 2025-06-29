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

        const { spaceId } = req.query as { spaceId: string};

        const response = await axios.get(`${API_URL}/spaces/${spaceId}/images`, { withCredentials: true, headers: { myToken: authToken } })

        return res.status(200).send(response.data)
    }
    catch (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}