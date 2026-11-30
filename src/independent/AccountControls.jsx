import { useRef,useState } from 'react'
import { request } from './client'
const labels={block_items:'Yeni içerik eklemeyi kısıtla',block_comments:'Yorum ve yanıt eklemeyi kısıtla',block_reactions:'Tepki eklemeyi / değiştirmeyi kısıtla',disabled:'Hesabı tamamen durdur'}
export default function AccountControls({onBusyChange}){
 const [username,setUsername]=useState(''),[account,setAccount]=useState(null),[draft,setDraft]=useState(null),[confirm,setConfirm]=useState(false)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const locked=useRef(false)
 async function perform(task){if(locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);setError('');setNotice('');try{await task()}catch(e){setError(e.message);setConfirm(false)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
 function receive(data){setAccount(data);setDraft(data);setConfirm(false)}
 function lookup(e){e.preventDefault();perform(async()=>{setAccount(null);setDraft(null);receive(await request('/api/collection/accounts/lookup?'+new URLSearchParams({username:username.trim()})))})}
 function save(){perform(async()=>{
  const data={user_id:account.user_id,revision:account.revision,...Object.fromEntries(Object.keys(labels).map(k=>[k,draft[k]]))}
  receive(await request('/api/collection/accounts/save',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}));setNotice('Hesap ayarları kaydedildi.')
 })}
 const changed=account&&Object.keys(labels).some(k=>account[k]!==draft[k])
 return <section className="independent-account-controls" aria-label="Hesap yönetimi">
  <form className="independent-activity-filters" onSubmit={lookup}><label>Kullanıcı adı<input required maxLength={30} value={username} disabled={busy} onChange={e=>{setUsername(e.target.value);setAccount(null);setDraft(null);setConfirm(false);setNotice('')}}/></label><button disabled={busy}>Ara</button></form>
  {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  {account&&<><p><strong>@{account.username}</strong> · {account.disabled?'Hesap durduruldu':'Hesap açık'}</p>
   {!account.editable?<p>Yönetici hesapları bu ekrandan kısıtlanamaz.</p>:<>
    <p>Kısmi kısıtlamalar mevcut içerikleri silmez; kullanıcı kendi kayıtlarını ve tepkilerini kaldırabilir. Hesabı tamamen durdurmak oturumlarını kapatır. Yeniden açıldığında tekrar giriş yapması gerekir.</p>
    <fieldset disabled={busy}><legend>Hesap kısıtlamaları</legend>{Object.entries(labels).map(([key,label])=><label key={key}><input type="checkbox" checked={draft[key]} onChange={e=>{setDraft(d=>({...d,[key]:e.target.checked}));setConfirm(false);setNotice('')}}/> {label}</label>)}</fieldset>
    {confirm?<div role="group" aria-label="Değişiklikleri onayla"><p>@{account.username} için bu değişiklikleri uygulamak istiyor musun?</p><ul>{Object.entries(labels).filter(([k])=>account[k]!==draft[k]).map(([k,label])=><li key={k}>{label}: {draft[k]?'Etkinleştirilecek':'Kaldırılacak'}</li>)}</ul><button type="button" disabled={busy} onClick={save}>Onayla ve kaydet</button><button type="button" disabled={busy} onClick={()=>setConfirm(false)}>Vazgeç</button></div>:<button type="button" disabled={busy||!changed} onClick={()=>setConfirm(true)}>Değişiklikleri kaydet</button>}
   </>}
  </>}
 </section>
}
