export type DurationType = 'Hours' | 'Days' | 'Weeks';
export const HOURS = Array.from({length: 23}, (_, i) => `${i + 1} ${i === 0 ? 'hour' : 'hours'}`);
export const DAYS = Array.from({length: 28}, (_, i) => `${i + 1} ${i === 0 ? 'day' : 'days'}`);
export const WEEKS = Array.from({length: 4}, (_, i) => `${i + 1} ${i === 0 ? 'week' : 'weeks'}`);
export const CLOCK_HOURS = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));
export const CLOCK_MINUTES = ['00','15','30','45'];
const ukParts = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function parts(now:Date){return Object.fromEntries(ukParts.formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));}
export function todayInUk(now:Date):string{const p=parts(now);return `${p.year}-${p.month}-${p.day}`}
export function datesFromUkToday(now:Date):string[]{const [y,m,d]=todayInUk(now).split('-').map(Number);return Array.from({length:28},(_,i)=>new Date(Date.UTC(y,m-1,d+i)).toISOString().slice(0,10))}
function ordinal(n:number){return `${n}${n%100>=11&&n%100<=13?'th':n%10===1?'st':n%10===2?'nd':n%10===3?'rd':'th'}`}
export function dateLabel(iso:string,now:Date):string{const [y,m,d]=iso.split('-').map(Number),date=new Date(Date.UTC(y,m-1,d)),dates=datesFromUkToday(now);const month=new Intl.DateTimeFormat('en-GB',{month:'long',timeZone:'UTC'}).format(date);const prefix=iso===dates[0]?'Today':iso===dates[1]?'Tomorrow':new Intl.DateTimeFormat('en-GB',{weekday:'long',timeZone:'UTC'}).format(date);return `${prefix}, the ${ordinal(d)} of ${month}`}
/** Return an unambiguous future UK quarter-hour, not an insurer-approved start time. */
export function validSelectedStart(date:string,hour:string,minute:string,now:Date):boolean{
 if(!datesFromUkToday(now).includes(date)||!CLOCK_HOURS.includes(hour)||!CLOCK_MINUTES.includes(minute))return false;
 const [year,month,day]=date.split('-').map(Number);const utc=Date.UTC(year,month-1,day,Number(hour),Number(minute));
 const candidates=[0,60].map(offset=>new Date(utc-offset*60000)).filter(x=>{const p=parts(x);return `${p.year}-${p.month}-${p.day}`===date&&p.hour===hour&&p.minute===minute});
 return candidates.length===1&&candidates[0].getTime()>now.getTime();
}
export function validEmail(email:string):boolean{return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())}
export function validMobile(mobile:string):boolean{return /^07\d{9}$/.test(mobile.replace(/[\s()-]/g,''))}
