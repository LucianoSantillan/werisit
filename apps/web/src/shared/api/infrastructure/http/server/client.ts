import axios from 'axios';

const serverApi = axios.create({
    baseURL: process.env.INTERNAL_API_URL || 'http://localhost:3000'
});

serverApi.interceptors.response.use(
    res => res,
    err => {
        console.error(`[SERVER] API error:`, err.message);
        return Promise.reject(err);
    }
);

export default serverApi;
