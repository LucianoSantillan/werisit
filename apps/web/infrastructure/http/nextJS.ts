import { NextRequest } from "next/server";

export const extractTokenFromReq = (req: NextRequest) => {
    const authToken = req.cookies.get('authToken')?.value;
    return authToken;
};