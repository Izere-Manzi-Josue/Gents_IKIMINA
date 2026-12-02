import "server-only";
import {cookies} from "next/headers";
import {prisma} from "@/lib/prisma";
import {SESSION_COOKIE} from "@/lib/auth";
export async function getSessionMember(){const token=(await cookies()).get(SESSION_COOKIE)?.value;if(!token)return null;const s=await prisma.session.findUnique({where:{token},include:{member:{include:{group:true}}}});if(!s||s.expiresAt<new Date()||s.member.status!=="ACTIVE"){if(s) await prisma.session.delete({where:{id:s.id}});return null}return s.member}
export async function requireMember(){const m=await getSessionMember();if(!m)throw new Error("UNAUTHORIZED");return m}
export async function requireAdmin(){const m=await requireMember();if(m.role!=="ADMIN")throw new Error("FORBIDDEN");return m}
