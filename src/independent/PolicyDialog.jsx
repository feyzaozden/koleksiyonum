import { useEffect,useState } from 'react'
import { readContent } from './contentClient'
import PrivacyContent from '../components/PrivacyContent'
export default function PolicyPage(){
 const [policy,setPolicy]=useState(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{const controller=new AbortController();setError('');readContent('privacy',{},controller.signal).then(data=>{if(!controller.signal.aborted)setPolicy(data.policy)}).catch(err=>{if(!controller.signal.aborted)setError(err.message)});return()=>controller.abort()},[attempt])
 return <section className="workspace-subpage" aria-labelledby="workspace-policy-title"><div className="add-item-dialog-heading"><h2 id="workspace-policy-title">{policy?.title||'Gizlilik politikası'}</h2></div>{error&&<p role="alert">{error}<button type="button" onClick={()=>setAttempt(v=>v+1)}>Tekrar dene</button></p>}{!policy&&!error&&<p role="status">Yükleniyor…</p>}{policy&&(policy.revision>0?<PrivacyContent body={policy.body}/>:<p>Deneme sitesi için henüz metin yayımlanmadı.</p>)}</section>
}
