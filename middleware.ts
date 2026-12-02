import {NextResponse} from "next/server";import type {NextRequest} from "next/server";
export function middleware(req:NextRequest){const has=req.cookies.has("ikimina_session");if(!has)return NextResponse.redirect(new URL("/login",req.url));return NextResponse.next()}
export const config={matcher:["/","/member/:path*","/admin/:path*"]};
