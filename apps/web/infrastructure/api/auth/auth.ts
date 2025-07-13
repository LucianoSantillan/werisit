import axios from 'axios';

export interface GoogleLoginParams {
    token: string;
}

export interface GoogleLoginResponse {
    token: string;
}

export const googleLogin = async ({ token }: GoogleLoginParams): Promise<GoogleLoginResponse> => {
    const res = await axios.post('/api/authenticate', { token });
    return res.data;

};

export const logoutApiHandler = async () => {
    const res = await axios.post('/api/logout');
};


