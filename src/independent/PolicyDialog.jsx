import { useEffect,useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { readContent } from './contentClient'
import PrivacyContent from '../components/PrivacyContent'
import { DateText } from '../components/ui'
import { lang, t } from '../i18n/index.js'

// Sayfa başlığı üst çubukta yazar; metnin kendi başlığı yalnızca farklıysa kutunun içinde gösterilir.
const PAGE_TITLE=t('Gizlilik politikası')

export default function PolicyPage(){
 const [policy,setPolicy]=useState(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{const controller=new AbortController();setError('');readContent('privacy',{},controller.signal).then(data=>{if(!controller.signal.aborted)setPolicy(data.policy)}).catch(err=>{if(!controller.signal.aborted)setError(err.message)});return()=>controller.abort()},[attempt])
 // İngilizce metin girilmemişse Türkçesi gösterilir.
 const english=lang==='en'&&Boolean(policy?.body_en?.trim())
 const title=english?policy.title_en:policy?.title
 const ownTitle=Boolean(title?.trim())&&title.trim().toLocaleLowerCase('tr')!==PAGE_TITLE.toLocaleLowerCase('tr')
 return <section className="workspace-subpage workspace-policy" aria-label={PAGE_TITLE}>
  <article className="policy-card">
   {error&&<div role="alert" className="auth-error"><p>{error}</p><button type="button" className="btn-cancel" onClick={()=>setAttempt(v=>v+1)}><RefreshCw aria-hidden="true"/>{t('Tekrar dene')}</button></div>}
   {!policy&&!error&&<p role="status" className="policy-status">{t('Yükleniyor…')}</p>}
   {policy&&(policy.revision>0?<>
    <header className="policy-head">
     {ownTitle&&<h2>{title}</h2>}
     {policy.updated_at&&<small>{t('Son güncelleme:')} <DateText value={policy.updated_at}/></small>}
    </header>
    <div className="privacy-content" lang={english?'en':'tr'}><PrivacyContent body={english?policy.body_en:policy.body}/></div>
   </>:<p className="policy-status">{t('Henüz metin yayımlanmadı.')}</p>)}
  </article>
 </section>
}
