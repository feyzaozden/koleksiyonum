import { useEffect, useState } from 'react'
import { readDiscussion } from './discussionClient'

export default function useEngagement(items) {
  const ids=items.map(item=>String(item.id)).join(',')
  const [values,setValues]=useState({}),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    setValues({});setError('')
    async function load(){
      const list=ids?ids.split(','):[], collected={}
      try{
        for(let offset=0;offset<list.length;offset+=100){
          const data=await readDiscussion('summary',{item_ids:list.slice(offset,offset+100).join(',')},controller.signal)
          for(const entry of data.entries)collected[entry.item_id]=entry
        }
        if(!controller.signal.aborted)setValues(collected)
      }catch(err){if(!controller.signal.aborted)setError(err.message)}
    }
    load();return()=>controller.abort()
  },[ids,attempt])
  return {values,error,reload:()=>setAttempt(value=>value+1)}
}
