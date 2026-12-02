import {PrismaNeon} from "@prisma/adapter-neon";
import {PrismaClient} from "@/generated/prisma/client";
const url=process.env.DATABASE_URL;
if(!url) throw new Error("DATABASE_URL is required.");
const adapter=new PrismaNeon({connectionString:url});
const g=globalThis as unknown as {prisma?:PrismaClient};
export const prisma=g.prisma??new PrismaClient({adapter});
if(process.env.NODE_ENV!=="production") g.prisma=prisma;
