import "./globals.css";import type {Metadata} from "next";
export const metadata:Metadata={title:"Gents IKIMINA for Investment",description:"Group savings and investment management"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
