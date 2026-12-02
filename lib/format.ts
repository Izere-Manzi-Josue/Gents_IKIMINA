export const rwf=(n:number,currency="RWF")=>new Intl.NumberFormat("en-RW").format(n)+" "+currency;
export const initials=(n:string)=>n.split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase();
export const monthKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
export const monthLabel=(key:string)=>new Intl.DateTimeFormat("en",{month:"short",year:"numeric"}).format(new Date(`${key}-01T00:00:00`));
export const monthsBetween=(start:Date,end:Date)=>{const out:string[]=[];let d=new Date(start.getFullYear(),start.getMonth(),1);const e=new Date(end.getFullYear(),end.getMonth(),1);while(d<=e){out.push(monthKey(d));d.setMonth(d.getMonth()+1)}return out};
