import { useEffect,useRef,useState } from 'react'
import { Search, ShieldAlert, ShieldCheck, UserX } from 'lucide-react'
import { request } from './client'
const labels={block_items:'Yeni içerik eklemeyi kısıtla',block_comments:'Yorum ve yanıt eklemeyi kısıtla',block_reactions:'Tepki eklemeyi / değiştirmeyi kısıtla',disabled:'Hesabı tamamen durdur'}
export default function AccountControls({onBusyChange}){
 const [username,setUsername]=useState(''),[account,setAccount]=useState(null),[draft,setDraft]=useState(null),[confirm,setConfirm]=useState(false)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const locked=useRef(false),dialog=useRef(null),cancelButton=useRef(null)
 useEffect(()=>{
  if(!confirm)return
  const element=dialog.current,opener=document.activeElement
  element.showModal();cancelButton.current?.focus()
  return()=>{element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
 },[confirm])
 async function perform(task){if(locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);setError('');setNotice('');try{await task()}catch(e){setError(e.message);setConfirm(false)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
 function receive(data){setAccount(data);setDraft(data);setConfirm(false)}
 function lookup(e){e.preventDefault();perform(async()=>{setAccount(null);setDraft(null);receive(await request('/api/collection/accounts/lookup?'+new URLSearchParams({username:username.trim()})))})}
 function save(){perform(async()=>{
  const data={user_id:account.user_id,revision:account.revision,...Object.fromEntries(Object.keys(labels).map(k=>[k,draft[k]]))}
  receive(await request('/api/collection/accounts/save',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}));setNotice('Hesap ayarları kaydedildi.')
 })}
 const changed=account&&Object.keys(labels).some(k=>account[k]!==draft[k])
 const changes=account?Object.entries(labels).filter(([k])=>account[k]!==draft[k]):[]
 const disabling=Boolean(account&&draft?.disabled&&!account.disabled)
 return <section className="independent-account-controls" aria-label="Hesap yönetimi">
  <form className="independent-activity-filters" onSubmit={lookup}>
   <label>Kullanıcı adı<input required maxLength={30} value={username} disabled={busy} onChange={e=>{setUsername(e.target.value);setAccount(null);setDraft(null);setConfirm(false);setNotice('')}}/></label>
   <div className="admin-filter-actions"><button type="submit" className="btn-cancel" disabled={busy}><Search aria-hidden="true"/>{busy&&!account?'Aranıyor…':'Ara'}</button></div>
  </form>
  {error&&<p role="alert" className="auth-error">{error}</p>}{notice&&<p role="status" className="admin-notice">{notice}</p>}
  {account&&<div className="admin-account-card">
   <div className="admin-account-head">
    <strong>@{account.username}</strong>
    <span className={'admin-account-state'+(account.disabled?' is-disabled':'')}>{account.disabled?<UserX aria-hidden="true"/>:<ShieldCheck aria-hidden="true"/>}{account.disabled?'Hesap durduruldu':'Hesap açık'}</span>
   </div>
   {!account.editable?<p className="admin-hint">Yönetici hesapları bu ekrandan kısıtlanamaz.</p>:<>
    <p className="admin-hint">Kısmi kısıtlamalar mevcut içerikleri silmez; kullanıcı kendi kayıtlarını ve tepkilerini kaldırabilir. Hesabı tamamen durdurmak oturumlarını kapatır. Yeniden açıldığında tekrar giriş yapması gerekir.</p>
    <fieldset className="admin-restrictions" disabled={busy}><legend>Hesap kısıtlamaları</legend>{Object.entries(labels).map(([key,label])=><label key={key}><input type="checkbox" checked={draft[key]} onChange={e=>{setDraft(d=>({...d,[key]:e.target.checked}));setConfirm(false);setNotice('')}}/>{label}</label>)}</fieldset>
    <div className="admin-form-actions"><button type="button" className="btn-cancel" disabled={busy||!changed} onClick={()=>setConfirm(true)}>Değişiklikleri kaydet</button></div>
   </>}
  </div>}
  {confirm&&account&&<dialog ref={dialog} className="delete-dialog" aria-labelledby="admin-account-confirm-title" onCancel={e=>{e.preventDefault();if(!busy)setConfirm(false)}}>
   <span className={disabling?'delete-dialog-symbol':'confirm-symbol'} aria-hidden="true"><ShieldAlert/></span>
   <h2 id="admin-account-confirm-title">@{account.username} için değişiklikler uygulansın mı?</h2>
   <ul className="admin-confirm-list">{changes.map(([k,label])=><li key={k}><strong>{label}</strong> · {draft[k]?'Etkinleştirilecek':'Kaldırılacak'}</li>)}</ul>
   <div className="modal-actions">
    <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={()=>setConfirm(false)}>Vazgeç</button>
    <button type="button" className={disabling?'btn-danger':'btn-save'} disabled={busy} onClick={save}>{busy?'Kaydediliyor…':'Onayla ve kaydet'}</button>
   </div>
  </dialog>}
 </section>
}
