/** Client notifications only; the server validates each customer request. */
export function notifySessionLost(){if(typeof window!=='undefined')window.dispatchEvent(new Event('goshorty-session-lost'))}
export async function customerFetch(input:RequestInfo|URL,init?:RequestInit){
 const response=await fetch(input,{...init,credentials:'same-origin',cache:'no-store'});
 if(response.status===401)notifySessionLost();
 return response;
}
