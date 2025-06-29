import axios from 'axios';
import { NextApiRequest, NextApiResponse } from 'next';

import { DEPRECATEDextractTokenFromReq } from '@/apps/web/utils/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
  try {
    const authToken = DEPRECATEDextractTokenFromReq(req);

    const response = await axios.post(`${API_URL}/items/match-items`, req.body, {
      headers: {
        'Content-Type': 'application/json',
        myToken: authToken,
      },
    });

    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('Error forwarding request:', error);
    res.status(500).json({ error: 'Error forwarding request' });
  }
};

export default handler;