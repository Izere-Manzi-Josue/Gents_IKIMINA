import {cookies} from "next/headers";
import crypto from "node:crypto";
import {prisma} from "@/lib/prisma";
import bcrypt from "bcryptjs";
export const SESSION_COOKIE="ikimina_session";
export async function hashPassword(p:string){return bcrypt.hash(p,12)}
export async function verifyPassword(p:string,h:string|null){return !!h && bcrypt.compare(p,h)}
export async function createSession(memberId:string){const token=crypto.randomBytes(32).toString("hex");const expiresAt=new Date(Date.now()+1000*60*60*24*14);await prisma.session.create({data:{token,memberId,expiresAt}});const c=await cookies();c.set(SESSION_COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",expires:expiresAt,path:"/"});}
export async function clearSession(){const c=await cookies();const token=c.get(SESSION_COOKIE)?.value;if(token) await prisma.session.deleteMany({where:{token}});c.delete(SESSION_COOKIE)}
export async function resetToken(){return crypto.randomBytes(32).toString("hex")}
