// eslint-disable @typescript-eslint/no-unused-vars

// pages/api/authenticate.ts
import cookie from 'cookie';
import { verify } from 'jsonwebtoken';
import type { NextApiRequest, NextApiResponse } from 'next';



import { DEPRECATEDextractTokenFromReq } from '@/apps/web/utils/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    try {
        const token = DEPRECATEDextractTokenFromReq(req)
        if (!token) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        // const serialized = serialize(TOKEN_KEY, myToken, {
        //     httpOnly: httpOnly,
        //     secure: secure,
        //     // sameSite: COOKIE_SAME_SITE as SameSite,
        //     maxAge: 0,
        //     path: COOKIE_PATH as string,
        //     domain
        // })

        // Set the token as a cookie
        verify(token, process.env.JWT_SECRET as string)

        res.setHeader('Set-Cookie', cookie.serialize('authToken', "", {
            httpOnly: true,
            secure: process.env.NODE_ENV !== 'development',
            maxAge: 0,
            sameSite: 'strict',
            path: '/',
        }));

        res.status(200).json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
}