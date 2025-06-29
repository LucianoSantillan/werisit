import axios from "axios";

export interface LoginGoogleParams {
    token: string;
}

export interface LoginGoogleResponse {
    token: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const loginGoogle = async ({ token }: LoginGoogleParams): Promise<LoginGoogleResponse> => {
    const yourEndpoint = `${API_URL}/login/api/auth/google`;
    const response = await axios.post(yourEndpoint, { token }, {withCredentials: true})
    return response.data;
};

export const logout = async (): Promise<void> => {
    const yourEndpoint = `${API_URL}/login/api/auth/logout`;
    await axios.post(yourEndpoint, {}, {withCredentials: true})
}

