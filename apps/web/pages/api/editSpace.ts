// eslint-disable @typescript-eslint/no-unused-vars

import fs from 'fs';

import axios from 'axios';
import formidable from 'formidable';
import { NextApiRequest, NextApiResponse } from 'next';

import { DEPRECATEDextractTokenFromReq } from '@/apps/web/utils/auth';



export const config = {
    api: {
        bodyParser: false, // Disable Next.js body parsing to handle raw request
    },
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const handler = async (req: NextApiRequest, res: NextApiResponse) => {

    const form = formidable({});

    form.parse(req, async (err, fields, files) => {

        if (err) {
            console.error('Error parsing form data:', err);
            return res.status(500).json({ error: 'Error parsing form data' });
        }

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
              // var reader = new FileReader();
              if (file) {
                const fileContent = fs.readFileSync(file.filepath);
                // reader.readAsDataURL(file);
                const blob = new Blob([fileContent]);
                formData.append(key, blob);
              }
    
            }
          }

        try {
            const { id } = req.query
            const authToken = DEPRECATEDextractTokenFromReq(req)
            // Forward the request to the external API    
            const response = await axios({
                method: 'patch',
                url: `${API_URL}/spaces/${id}`,
                data: formData, // Forward the raw request body
                withCredentials: true,
                headers: {
                    // ...req.headers, // Forward the original headers
                    myToken: authToken
                    // host: 'your-external-api.com', // Ensure the host header is correct
                },
            });

            // Forward the response from the external API back to the client
            res.status(response.status).json(response.data);
        } catch (error) {
            res.status(500).json({ error: 'Error forwarding request' });
        }
    });

};

export default handler;