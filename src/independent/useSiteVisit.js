import { useEffect } from 'react'
import { request } from './client'

// One ID per HTML document, not localStorage/sessionStorage: a new tab or reload
// gets a new ID; React remounts and retries keep the same ID.
const documentId=crypto.randomUUID()
const navigation=performance.getEntriesByType('navigation')[0]?.type
const navigationKind=['navigate','reload','back_forward'].includes(navigation)?navigation:'navigate'
const sent=new Set()
export default function useSiteVisit(userId){
 useEffect(()=>{
  if(!userId||sent.has(userId))return
  const controller=new AbortController();let pending=false,attempts=0,timer
  async function send(){
   if(document.hidden||pending||sent.has(userId)||attempts>=3||controller.signal.aborted)return
   pending=true;attempts++
   try{
    await request('/api/collection/activity/visit',controller.signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({document_id:documentId,navigation_kind:navigationKind})})
    sent.add(userId)
   }catch(error){
    // Visit collection is best-effort and must not interrupt normal application use.
    if(!controller.signal.aborted&&(!error.status||error.status>=500)&&attempts<3)timer=setTimeout(send,attempts*3000)
   }finally{pending=false}
  }
  send();document.addEventListener('visibilitychange',send);window.addEventListener('online',send)
  return()=>{controller.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',send);window.removeEventListener('online',send)}
 },[userId])
}
