import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:{default:"LOOKSY — Digital Safety, Made Clear.",template:"%s — LOOKSY"},description:"Practical cybersecurity tools and guidance for everyday digital life.",icons:{icon:"/favicon.png"}};
export default function RootLayout({children}:{children:React.ReactNode}){return<html lang="en"><body>{children}</body></html>}
