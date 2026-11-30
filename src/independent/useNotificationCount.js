import { useEffect, useState } from 'react'
import { readNotifications } from './notificationClient'
import { readContent } from './contentClient'

export default function useNotificationCount(enabled){
 const [counts,setCounts]=useState({personal:0,news:0})
 const [count,setCount]=useState(0),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{
  if(!enabled){setCount(0);return}
  const controller=new AbortController();let pending=false
  async function load(){
   if(document.hidden||pending)return
   pending=true
   try{const [data,news]=await Promise.all([readNotifications('count',{},controller.signal),readContent('count',{},controller.signal)]);if(!controller.signal.aborted){setCounts({personal:data.unread,news:news.unread});setCount(data.unread+news.unread);setError('')}}
   catch(err){if(!controller.signal.aborted)setError(err.message)}finally{pending=false}
  }
  load();const timer=setInterval(load,30000)
  window.addEventListener('independent-content-changed',load);window.addEventListener('focus',load);document.addEventListener('visibilitychange',load)
  return()=>{controller.abort();clearInterval(timer);window.removeEventListener('independent-content-changed',load);window.removeEventListener('focus',load);document.removeEventListener('visibilitychange',load)}
 },[enabled,attempt])
 return {count,counts,error,refresh:()=>setAttempt(value=>value+1)}
}
