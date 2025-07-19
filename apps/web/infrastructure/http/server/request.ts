import { NextRequest } from "next/server";

export const extractToken = (req: NextRequest) => {
    const authToken = req.cookies.get('authToken')?.value;
    return authToken;
};