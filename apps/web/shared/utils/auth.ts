import { NextApiRequest } from "next"
import { NextRequest } from "next/server";

//will be replaced to work with route handler responses
export const DEPRECATEDextractTokenFromReq = (req: NextApiRequest) => {
    const { authToken } = req.cookies
    return authToken
}


export const extractTokenFromReq = (req: NextRequest) => {
    const authToken = req.cookies.get('authToken')?.value;
    return authToken;
};