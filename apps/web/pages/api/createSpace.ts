// eslint-disable @typescript-eslint/no-unused-vars

// pages/api/authenticate.ts
import fs from 'fs';

import axios, { AxiosError } from 'axios';
import formidable from 'formidable';
import type { NextApiRequest, NextApiResponse } from 'next';

import { DEPRECATEDextractTokenFromReq } from '@/apps/web/utils/auth';


// import { cookies } from 'next/headers';


export const config = {
    api: {
        bodyParser: false, // Disable Next.js body parsing to handle raw request
    },
};

const API_URL = process.env.NEXT_PUBLIC_API_URL


function isAxiosError(error: any): error is AxiosError {
    return error.isAxiosError === true;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    try {
        const form = formidable({});

        form.parse(req, async (err, fields, files) => {

            console.log('2.1---- fields:', fields);
            if (err) {
                console.error('Error parsing form data:', err);
                return res.status(500).json({ error: 'Error parsing form data' });
            }

            try {
                const authToken = DEPRECATEDextractTokenFromReq(req);
                const formData = new FormData();

                // Append fields to FormData
                for (const key in fields) {
                    const value = fields[key];
                    if (Object.prototype.hasOwnProperty.call(fields, key)) {
                        if (Array.isArray(value)) {
                            value.forEach((v) => {
                                formData.append(key, v);
                            });
                        } else {
                            formData.append(key, value || '');
                        }
                    }
                }

                for (const key in files) {
                    if (Object.prototype.hasOwnProperty.call(files, key)) {
                        const file = files[key]?.[0];
                        const keyName = files[key]
                        if (file) {
                            const fileContent = fs.readFileSync(file.filepath);
                            const blob = new Blob([fileContent]);
                            formData.append(key, blob);
                        }

                    }
                }

                console.log('3 ---- formData:', formData);
                const response = await axios({
                    method: 'post',
                    url: `${API_URL}/spaces`,
                    data: formData,
                    withCredentials: true,
                    headers: {
                        'Content-Type': 'multipart/form-data',
                        myToken: authToken,
                    },
                });

                // Forward the response from the external API back to the client
                res.status(response.status).json(response.data);


            }
            catch (error) {
                if (isAxiosError(error)) {
                    console.error('Axios error:', error.response?.data);
                    return res.status(error.response?.status || 500).json({
                        error: 'Request failed',
                        message: error.response?.data && typeof error.response.data === 'object' && 'message' in error.response.data ? error.response.data.message : error.message,
                        status: error.response?.status,
                    });
                } else {
                    console.error('Unexpected error:', error);
                    return res.status(500).json({ error: 'Internal Server Error' });
                }
            }
        });

    } catch (error) {
        console.error('Error forwarding request', error);
        res.status(500).json({ error: 'Error forwarding request' });
    }
}


// try {
//     const name = req.body.name;
//     const authToken = extractTokenFromReq(req);
//     if (!authToken) {
//         return res.status(401).json({ error: 'Unauthorized' });
//     }

//     const response = await axios.post(`${API_URL}/spaces`, { name }, { withCredentials: true, headers: { myToken: authToken } });
//     return res.status(200).send(response.data);
// } catch (error) {
//     if (isAxiosError(error)) {
//         console.error('Axios error:', error.response?.data);
//         return res.status(error.response?.status || 500).json({
//             error: 'Request failed',
//             message: error.response?.data && typeof error.response.data === 'object' && 'message' in error.response.data ? error.response.data.message : error.message,
//             status: error.response?.status,
//         });
//     } else {
//         console.error('Unexpected error:', error);
//         return res.status(500).json({ error: 'Internal Server Error' });
//     }
// }
// }