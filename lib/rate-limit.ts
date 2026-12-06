const b=new Map<string,{c:number;r:number}>();let lc=0;
export function rateLimit(k:string,l:number,w:number){const n=Date.now();if(n-lc>60000){lc=n;for(const[x,v]of b)if(v.r<=n)b.delete(x)}const v=b.get(k);if(!v||v.r<=n){b.set(k,{c:1,r:n+w});return true}if(v.c>=l)return false;v.c++;return true}
export function clientKey(r:Request){const f=r.headers.get('x-forwarded-for');return f?f.split(',')[0].trim():'local'}
