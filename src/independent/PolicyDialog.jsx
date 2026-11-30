import { useEffect,useRef,useState } from 'react'
import { readContent } from './contentClient'
import PrivacyContent from '../components/PrivacyContent'
export default function PolicyDialog({onClose}){
 const dialog=useRef(null),[policy,setPolicy]=useState(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{const el=dialog.current,opener=document.activeElement;el.showModal();return()=>{el.close();if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 useEffect(()=>{const controller=new AbortController();setError('');readContent('privacy',{},controller.signal).then(data=>{if(!controller.signal.aborted)setPolicy(data.policy)}).catch(err=>{if(!controller.signal.aborted)setError(err.message)});return()=>controller.abort()},[attempt])
 return <dialog ref={dialog} className="add-item-dialog" aria-label="Gizlilik politikası" onCancel={e=>{e.preventDefault();onClose()}}><div className="add-item-dialog-heading"><h2>{policy?.title||'Gizlilik politikası'}</h2><button type="button" aria-label="Kapat" onClick={onClose}>×</button></div>{error&&<p role="alert">{error}<button type="button" onClick={()=>setAttempt(v=>v+1)}>Tekrar dene</button></p>}{!policy&&!error&&<p role="status">Yükleniyor…</p>}{policy&&(policy.revision>0?<PrivacyContent body={policy.body}/>:<p>Deneme sitesi için henüz metin yayımlanmadı.</p>)}</dialog>
}
