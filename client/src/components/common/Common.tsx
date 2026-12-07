import {useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {errorText} from '../../lib/api';
import type {Pagination,PublicUser,Debate,Stance} from '../../types/debate';
export const label=(x:string)=>x==='for'?'Support':x==='against'?'Oppose':x.replaceAll('_',' ').replace(/^./,s=>s.toUpperCase());
export const date=(x:string)=>new Date(x).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
export function Avatar({user}:{user?:PublicUser|null}){const [failed,setFailed]=useState(false);const src=user?.avatar?safeLink(user.avatar):null;return <span className="avatar">{src&&!failed?<img src={src} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:user?.name?.slice(0,2).toUpperCase()||'?'}</span>}
export function UserLink({user}:{user?:PublicUser|null}){return user?<Link className="author" to={`/profile/${encodeURIComponent(user.username)}`}><Avatar user={user}/><span><b>{user.name}</b><small>@{user.username}</small></span></Link>:<span className="muted">Unknown user</span>}
export function Empty({children}:{children:ReactNode}){return <div className="empty">{children}</div>}
export function ErrorBox({error}:{error:unknown}){return error?<div className="error" role="alert">{errorText(error)}</div>:null}
export function Pending(){return <div className="panel loading" role="status">Loading…</div>}
export function Heading({title,sub,children}:{title:string;sub?:string;children?:ReactNode}){return <div className="page-heading"><div><div className="eyebrow">DEBATE HUB / COMMUNITY</div><h1>{title}</h1>{sub&&<p className="muted">{sub}</p>}</div>{children}</div>}
export function Pager({pagination,onPage}:{pagination?:Pagination;onPage:(n:number)=>void}){if(!pagination||pagination.totalPages<2)return null;return <div className="inline pager"><button disabled={pagination.page===1} onClick={()=>onPage(pagination.page-1)}>Previous</button><small>Page {pagination.page} of {pagination.totalPages}</small><button disabled={pagination.page>=pagination.totalPages} onClick={()=>onPage(pagination.page+1)}>Next</button></div>}
export function StatusBadge({status}:{status:Debate['status']}){return <span className={`kind status-${status}`}>{label(status)}</span>}
export function Countdown({debate}:{debate:Debate}){const [now,setNow]=useState(Date.now());useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);if(debate.status==='completed')return <small>Ended {date(debate.endsAt)}</small>;const end=debate.status==='scheduled'?debate.startsAt:debate.status==='open'?debate.votingStartsAt:debate.endsAt;const secs=Math.max(0,Math.floor((Date.parse(end)-now)/1000));return <small>{debate.status==='scheduled'?'Starts':debate.status==='open'?'Voting opens':'Closes'} in {Math.floor(secs/86400)>0?`${Math.floor(secs/86400)}d `:''}{String(Math.floor(secs/3600)%24).padStart(2,'0')}:{String(Math.floor(secs/60)%60).padStart(2,'0')}:{String(secs%60).padStart(2,'0')}</small>}
export function Side({stance}:{stance:Stance}){return <span className={`kind stance-${stance}`}>{label(stance)}</span>}
export function safeLink(s:string){try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}}
