export type Vehicle = { registration:string; make:string; model:string; year:number; fuelType:string; engineCapacityCC?:number; variant?:string; description?:string };
const HISTORY = 'goshorty-recent-vehicles-v1';
const DRAFT = 'goshorty-quote-draft-v1';
export function getHistory(): Vehicle[] { try { const x=JSON.parse(localStorage.getItem(HISTORY)||'[]'); return Array.isArray(x)?x.filter(v=>v && typeof v.registration==='string' && typeof v.make==='string' && typeof v.model==='string').slice(0,20):[]; } catch { return []; } }
export function storeVehicle(v:Vehicle) { try { localStorage.setItem(HISTORY,JSON.stringify([v,...getHistory().filter(x=>x.registration!==v.registration)].slice(0,20))); } catch {} }
export function getDraft(): Record<string, unknown> { try { const x=JSON.parse(sessionStorage.getItem(DRAFT)||'{}'); return x && typeof x==='object' && !Array.isArray(x)?x:{}; } catch { return {}; } }
export function saveDraft(part:Record<string,unknown>) { try { sessionStorage.setItem(DRAFT,JSON.stringify({...getDraft(),...part})); } catch {} }
export async function lookup(registration:string):Promise<Vehicle> { const response=await fetch('/api/vehicle-lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({registration}),cache:'no-store'}); const result=await response.json(); if(!response.ok || !result.success) throw new Error(result.message || 'Vehicle lookup is temporarily unavailable.'); return result.vehicle; }
