import {createContext,useContext,useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {bindSession,refresh,send,setSession} from '../lib/api';
import type {Session} from '../lib/api';
import type {User} from '../types/debate';
interface Auth {user:User|null;loading:boolean;login:(email:string,password:string)=>Promise<void>;register:(data:object)=>Promise<void>;logout:()=>Promise<void>;updateUser:(u:Partial<User>)=>void}
const Context=createContext<Auth|null>(null);
export function AuthProvider({children}:{children:ReactNode}){const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true);const qc=useQueryClient();useEffect(()=>{const unbind=bindSession(s=>{setUser(s?.user??null);if(!s){qc.removeQueries({predicate:q=>q.queryKey[0]==='private'})}});let active=true;refresh().catch(()=>{}).finally(()=>{if(active)setLoading(false)});return()=>{active=false;unbind()}},[qc]);return <Context.Provider value={{user,loading,login:async(email,password)=>{const s=await send<Session>('post','/auth/login',{email,password});qc.removeQueries({predicate:q=>q.queryKey[0]==='private'});setSession(s)},register:async data=>{await send('post','/auth/register',data)},logout:async()=>{await send('post','/auth/logout');setSession(null);qc.clear()},updateUser:u=>setUser(old=>old?{...old,...u}:old)}}>{children}</Context.Provider>}
export function useAuth(){const x=useContext(Context);if(!x)throw new Error('AuthProvider missing');return x}
