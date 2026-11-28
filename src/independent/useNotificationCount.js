import { useEffect, useState } from 'react'
import { readNotifications } from './notificationClient'

export default function useNotificationCount(enabled){
 const [count,setCount]=useState(0),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{
  if(!enabled){setCount(0);return}
  const controller=new AbortController();let pending=false
  async function load(){
   if(document.hidden||pending)return
   pending=true
   try{const data=await readNotifications('count',{},controller.signal);if(!controller.signal.aborted){setCount(data.unread);setError('')}}
   catch(err){if(!controller.signal.aborted)setError(err.message)}finally{pending=false}
  }
  load();const timer=setInterval(load,30000)
  window.addEventListener('focus',load);document.addEventListener('visibilitychange',load)
  return()=>{controller.abort();clearInterval(timer);window.removeEventListener('focus',load);document.removeEventListener('visibilitychange',load)}
 },[enabled,attempt])
 return {count,error,refresh:()=>setAttempt(value=>value+1)}
}
