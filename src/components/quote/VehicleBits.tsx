import Image from 'next/image';
import type {Vehicle} from './storage';
export function Plate({registration}:{registration:string}) {return <div className="q-plate"><div className="q-uk"><span aria-hidden="true">🇬🇧</span><small>UK</small></div><strong>{registration}</strong></div>}
export function MakeMark({make}:{make:string}) {return <div className="q-mark"><span>{make}</span></div>}
export function Recent({vehicles,onPick}:{vehicles:Vehicle[];onPick:(v:Vehicle)=>void}) {if(!vehicles.length)return null;return <div className="q-recent" aria-label="Recent vehicles">{vehicles.map(v=><button type="button" key={v.registration} className="q-recent-item" onClick={()=>onPick(v)}>{v.make.trim().toUpperCase()==='FORD'?<div className="q-mark"><Image src="/vehicle-marks/ford.svg" width={52} height={19} alt="Ford" unoptimized/></div>:<MakeMark make={v.make}/>}<span className="q-recent-info"><b>{v.registration}</b><small>{v.make} {v.model}</small></span></button>)}</div>}
export function Arrow(){return <span aria-hidden="true" className="q-arrow">➜</span>}

export function CameraIcon(){return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>}
