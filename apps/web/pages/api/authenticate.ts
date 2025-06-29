// eslint-disable @typescript-eslint/no-unused-vars

// pages/api/authenticate.ts
import cookie from 'cookie';
import type { NextApiRequest, NextApiResponse } from 'next';

import { loginGoogle } from '@/apps/web/services/users.service';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === 'POST') {
        const { token } = req.body;

        // Call your external API to verify the token
        try {

            const { token: apiToken } = await loginGoogle({ token });

            // Set the token as a cookie
            res.setHeader('Set-Cookie', cookie.serialize('authToken', apiToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV !== 'development',
                maxAge: 60 * 60 * 24 * 7, // 1 week
                sameSite: 'strict',
                path: '/',
            }));

            res.status(200).json({ success: true });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    } else {
        res.status(405).json({ error: 'Method Not Allowed' });
    }
}