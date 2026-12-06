import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import type { ReceiptScanResult } from "@/lib/scan-types";
export const runtime="nodejs";export const dynamic="force-dynamic";
const D=[/(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/,/\b(\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{2,4})\b/i,/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{2,4}\b/i];
const T=[/(?:grand\s+total|total\s+(?:amount|payable)|amount\s+paid|net\s+amount|final\s+total)\D{0,20}?(?:rs\.?|inr|₹|\$|€|£)?\s*([\d,]+(?:\.\d{1,2})?)/i,/(?:rs\.?|inr|₹|\$|€|£)\s*([\d,]+(?:\.\d{1,2})?)\s*(?:only)?\s*$/im];
const C=[{b:/\bvisa\b/i,n:"Visa"},{b:/\bmaster\s?card\b|\bmc\b/i,n:"Mastercard"},{b:/\brupay\b/i,n:"RuPay"},{b:/\bamex\b|american\s+express/i,n:"American Express"},{b:/\bdiscover\b/i,n:"Discover"}];
const PAY=/\b(upi|gpay|phonepe|paytm|amazon pay|bhim|net banking|debit card|credit card)\b/i;
const SUS=[{p:/\b(share|send|enter|provide|tell us|disclose)\b[^.\n]{0,60}\b(otp|one[- ]time password|pin|cvv|card number|password|aadhar|aadhaar|pan)\b/i,l:"Requests sensitive verification data",d:"The text asks the reader to share an OTP, PIN, CVV or ID number. Genuine payment receipts never request these — treat this document as a scam attempt."},{p:/\b(verify|confirm|approve)\b[^.\n]{0,40}\b(payment|transaction|mandate|autopay|subscription)\b[^.\n]{0,40}\b(link|here|http)/i,l:"Embedded verification link",d:"The document contains a link asking you to verify a payment. Verify transactions only inside your bank or payment app."},{p:/\b(customer care|support|helpline|call now|whatsapp)\b[^\n]{0,60}\b(\+?\d[\d\s-]{7,}|@)/i,l:"Unverified contact channel",d:"The document pushes a phone number or messaging handle for 'support'. Verify contact details against official channels."}];
export async function POST(request:Request){
 if(!rateLimit(`receipt:${clientKey(request)}`,8,60000))return NextResponse.json({error:"Too many requests."},{status:429});
 let body:any;try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request body."},{status:400})}
 const text=typeof body?.text==="string"?body.text.trim():"";
 if(!text)return NextResponse.json({error:"No receipt text provided."},{status:400});
 if(text.length>100000)return NextResponse.json({error:"Text too long."},{status:400});
 if(text.length<15)return NextResponse.json({error:"Too little text extracted. Try a clearer image."},{status:400});
 const lines:string[]=text.split(/\r?\n/).map((l:string)=>l.trim()).filter(Boolean);
 const fields:{label:string;value:string|null;confidence:"high"|"medium"|"low"}[]=[];
 const ind:{label:string;detail:string;severity:"info"|"warning"}[]=[];
 const rec=new Set<string>();
 const merch=lines.find(l=>/[a-zA-Z]{3}/.test(l)&&!/^(total|subtotal|tax|cash|card|visa|master|rupay|date|time|invoice|bill|receipt)/i.test(l)&&l.length<80);
 fields.push({label:"Merchant",value:merch??null,confidence:merch?"medium":"low"});
 let dt:string|null=null;for(const l of lines){for(const p of D){const m=l.match(p);if(m){dt=m[0];break}}if(dt)break}
 fields.push({label:"Date",value:dt,confidence:dt?"medium":"low"});
 let tot:string|null=null;for(const p of T){const m=text.match(p);if(m&&m[1]){tot=m[1];break}}
 if(!tot){const am=[...text.matchAll(/(?:rs\.?|inr|₹|\$|€|£)\s*([\d,]+(?:\.\d{1,2})?)/gi)].map(m=>({raw:m[0],v:parseFloat(m[1].replace(/,/g,""))}));if(am.length){const b=am.reduce((a,x)=>x.v>a.v?x:a);tot=b.raw.replace(/^[^\d]*/,"")}}
 fields.push({label:"Total",value:tot,confidence:tot?"medium":"low"});
 const card=C.find(c=>c.b.test(text));const pay=card?card.n:PAY.test(text)?"Digital payment (UPI/bank)":null;
 fields.push({label:"Payment method",value:pay,confidence:pay?"medium":"low"});
 const ref=text.match(/\b(?:txn|transaction|utr|ref(?:erence)?|order|invoice)\s*(?:no\.?|id|#|:)?\s*[:#]?\s*([A-Za-z0-9-]{6,20})\b/i);
 fields.push({label:"Reference",value:ref?ref[1]:null,confidence:ref?"medium":"low"});
 for(const s of SUS)if(s.p.test(text))ind.push({label:s.l,detail:s.d,severity:"warning"});
 if(ind.length)rec.add("Do not follow instructions or links inside this document. Verify the transaction directly in your bank or payment app.");
 if(tot)rec.add("Compare the total and merchant name against your own records — genuine receipts match what you actually paid.");
 if(!card&&!PAY.test(text))rec.add("No payment method detected. If this claims a payment occurred, verify it in your bank statement or payment app.");
 rec.add("If you did not make this purchase or recognise the merchant, treat it as a potential scam and report it via the Emergency Guide.");
 const cnt=fields.filter(f=>f.value).length;
 const status:ReceiptScanResult["status"]=ind.length?"complete":cnt>=3?"complete":cnt>=1?"partial":"unavailable";
 const r:ReceiptScanResult={status,message:status==="unavailable"?"Very little readable text was extracted. Try a sharper photo.":status==="partial"?"Only partial details could be extracted.":undefined,ocrUsed:true,fields,indicators:ind,recommendations:[...rec],disclaimer:"Receipt analysis extracts text and checks for suspicious patterns. It cannot verify whether a merchant is legitimate or a payment occurred — always confirm against your own bank or payment records."};
 return NextResponse.json(r);
}
