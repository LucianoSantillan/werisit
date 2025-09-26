import { parse } from 'cookie';
import { jwtVerify } from 'jose'
import { NextRequest, NextResponse } from 'next/server'

import { routes } from './src/shared/lib/navigation/routes'

const url = (path: string, request: NextRequest) => new URL(path, request.url)

const JWT_TOKEN = process.env.JWT_SECRET;


export async function middleware(req: NextRequest) {

    console.log('JWT_TOKEN:', JWT_TOKEN);

    const { authToken } = parse(req.headers.get('cookie') || '');
    if (req.nextUrl.pathname === routes.LOGIN) {
        if (authToken) {
            return NextResponse.redirect(url(routes.HOME, req))
        }
    }
    else {
        if (!authToken) {
            return NextResponse.redirect(url(routes.LOGIN, req))
        }
        try {
            await jwtVerify(authToken, new TextEncoder().encode(JWT_TOKEN))
            if (req.nextUrl.pathname === "/") {
                return NextResponse.redirect(url(routes.HOME, req))
            }
        } catch (error) {
            console.error(error)
            return NextResponse.redirect(url(routes.LOGIN, req))
        }
    }

    return NextResponse.next()
}


// export async function middleware(request: NextRequest) {
//     const cookieStore = cookies();
//     const verify = cookieStore.get(TOKEN_KEY);
//     const token = request.cookies.get(TOKEN_KEY)
//     if (request.nextUrl.pathname === routes.LOGIN) {
//         if (token) {
//             return NextResponse.redirect(url(routes.HOME, request))
//         }
//     }
//     else if (request.nextUrl.pathname === routes.HOME) {
//         if (!token) {
//             return NextResponse.redirect(url(routes.LOGIN, request))
//         }
//         try {
//             await jwtVerify(token.value, new TextEncoder().encode(JWT_TOKEN))
//         } catch (error) {
//             console.error(error)
//             return NextResponse.redirect(url(routes.LOGIN, request))
//         }
//     }

//     return NextResponse.next()
// }

export const config = {
    matcher: ['/login', '/'],
}