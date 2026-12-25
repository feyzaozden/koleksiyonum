import { useEffect,useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { readContent } from './contentClient'
import PrivacyContent from '../components/PrivacyContent'
import { DateText } from '../components/ui'

// Sayfa başlığı üst çubukta yazar; metnin kendi başlığı yalnızca farklıysa kutunun içinde gösterilir.
const PAGE_TITLE='Gizlilik politikası'

export default function PolicyPage(){
 const [policy,setPolicy]=useState(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{const controller=new AbortController();setError('');readContent('privacy',{},controller.signal).then(data=>{if(!controller.signal.aborted)setPolicy(data.policy)}).catch(err=>{if(!controller.signal.aborted)setError(err.message)});return()=>controller.abort()},[attempt])
 const ownTitle=Boolean(policy?.title?.trim())&&policy.title.trim().toLocaleLowerCase('tr')!==PAGE_TITLE.toLocaleLowerCase('tr')
 return <section className="workspace-subpage workspace-policy" aria-label={PAGE_TITLE}>
  <article className="policy-card">
   {error&&<div role="alert" className="auth-error"><p>{error}</p><button type="button" className="btn-cancel" onClick={()=>setAttempt(v=>v+1)}><RefreshCw aria-hidden="true"/>Tekrar dene</button></div>}
   {!policy&&!error&&<p role="status" className="policy-status">Yükleniyor…</p>}
   {policy&&(policy.revision>0?<>
    <header className="policy-head">
     {ownTitle&&<h2>{policy.title}</h2>}
     {policy.updated_at&&<small>Son güncelleme: <DateText value={policy.updated_at}/></small>}
    </header>
    <div className="privacy-content"><PrivacyContent body={policy.body}/></div>
   </>:<p className="policy-status">Deneme sitesi için henüz metin yayımlanmadı.</p>)}
  </article>
 </section>
}
