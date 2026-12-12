export type DurationType = 'Hours' | 'Days' | 'Weeks';
export const HOURS = Array.from({length: 23}, (_, i) => `${i + 1} ${i === 0 ? 'hour' : 'hours'}`);
export const DAYS = Array.from({length: 28}, (_, i) => `${i + 1} ${i === 0 ? 'day' : 'days'}`);
export const WEEKS = Array.from({length: 4}, (_, i) => `${i + 1} ${i === 0 ? 'week' : 'weeks'}`);
export const CLOCK_HOURS = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));
export const CLOCK_MINUTES = ['00','15','30','45'];
/** Calendar dates follow the browser/device time zone, not a fixed screenshot date. */
export function todayOnDevice(now:Date):string{return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`}
export function datesFromDeviceToday(now:Date):string[]{const [y,m,d]=todayOnDevice(now).split('-').map(Number);return Array.from({length:28},(_,i)=>new Date(Date.UTC(y,m-1,d+i)).toISOString().slice(0,10))}
function ordinal(n:number){return `${n}${n%100>=11&&n%100<=13?'th':n%10===1?'st':n%10===2?'nd':n%10===3?'rd':'th'}`}
export function dateLabel(iso:string,now:Date):string{const [y,m,d]=iso.split('-').map(Number),date=new Date(Date.UTC(y,m-1,d)),dates=datesFromDeviceToday(now);const month=new Intl.DateTimeFormat('en-GB',{month:'long',timeZone:'UTC'}).format(date);const prefix=iso===dates[0]?'Today':iso===dates[1]?'Tomorrow':new Intl.DateTimeFormat('en-GB',{weekday:'long',timeZone:'UTC'}).format(date);return `${prefix}, the ${ordinal(d)} of ${month}`}
/** Require a future, unambiguous time in the device's local time zone. */
export function validSelectedStart(date:string,hour:string,minute:string,now:Date):boolean{
 if(!datesFromDeviceToday(now).includes(date)||!CLOCK_HOURS.includes(hour)||!CLOCK_MINUTES.includes(minute))return false;
 const [year,month,day]=date.split('-').map(Number),h=Number(hour),m=Number(minute);
 const local=new Date(year,month-1,day,h,m,0,0);
 if(local.getFullYear()!==year||local.getMonth()!==month-1||local.getDate()!==day||local.getHours()!==h||local.getMinutes()!==m)return false;
 // Detect repeated local times at clock changes, including non-hour transitions.
 for(let delta=-180;delta<=180;delta++){if(delta===0)continue;const other=new Date(local.getTime()+delta*60000);if(other.getFullYear()===year&&other.getMonth()===month-1&&other.getDate()===day&&other.getHours()===h&&other.getMinutes()===m)return false}
 return local.getTime()>now.getTime();
}
export function validEmail(email:string):boolean{return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())}
export function validMobile(mobile:string):boolean{return /^07\d{9}$/.test(mobile.replace(/[\s()-]/g,''))}
