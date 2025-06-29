// pages/api/authenticate.ts
import axios from 'axios';
import type { NextApiRequest, NextApiResponse } from 'next';
import queryString from 'query-string';

import { DEPRECATEDextractTokenFromReq } from '@/apps/web/utils/auth';

// import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    try {
        const authToken = DEPRECATEDextractTokenFromReq(req)
        if (!authToken) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        // setAuthInsideReqCookies(req, authToken)
        // req.cookies = { ...req.cookies, myToken: authToken }
        // const cookieStore = cookies()
        // const token = cookieStore.get('authToken')

        const { page, filterText } = req.query as { page: string, filterText: string };

        const queryParams = queryString.stringify({ page, filterText });
        const url = `${API_URL}/spaces?${queryParams}`;

        // let url = `${API_URL}/spaces?page=${page}`;

        // if (filterText) {
        //     url += `&filterText=${encodeURIComponent(filterText)}`;
        // }


        const response = await axios.get(url, { headers: { myToken: authToken } })
        return res.status(200).send(response.data)
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}