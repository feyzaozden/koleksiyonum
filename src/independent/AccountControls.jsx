import { useEffect,useRef,useState } from 'react'
import { Search, ShieldAlert, ShieldCheck, Trash2, UserX } from 'lucide-react'
import { request } from './client'
const labels={block_items:'Yeni içerik eklemeyi kısıtla',block_comments:'Yorum ve yanıt eklemeyi kısıtla',block_reactions:'Tepki eklemeyi / değiştirmeyi kısıtla',disabled:'Hesabı tamamen durdur'}
export default function AccountControls({onBusyChange}){
 const [username,setUsername]=useState(''),[account,setAccount]=useState(null),[draft,setDraft]=useState(null),[confirm,setConfirm]=useState(false),[removing,setRemoving]=useState(false),[typed,setTyped]=useState('')
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const locked=useRef(false),dialog=useRef(null),cancelButton=useRef(null),removeDialog=useRef(null),typedInput=useRef(null)
 useEffect(()=>{
  if(!removing)return
  const element=removeDialog.current,opener=document.activeElement
  element.showModal();typedInput.current?.focus()
  return()=>{element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
 },[removing])
 useEffect(()=>{
  if(!confirm)return
  const element=dialog.current,opener=document.activeElement
  element.showModal();cancelButton.current?.focus()
  return()=>{element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
 },[confirm])
 async function perform(task){if(locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);setError('');setNotice('');try{await task()}catch(e){setError(e.message);setConfirm(false);setRemoving(false)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
 function receive(data){setAccount(data);setDraft(data);setConfirm(false)}
 function lookup(e){e.preventDefault();perform(async()=>{setAccount(null);setDraft(null);receive(await request('/api/collection/accounts/lookup?'+new URLSearchParams({username:username.trim()})))})}
 function save(){perform(async()=>{
  const data={user_id:account.user_id,revision:account.revision,...Object.fromEntries(Object.keys(labels).map(k=>[k,draft[k]]))}
  receive(await request('/api/collection/accounts/save',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}));setNotice('Hesap ayarları kaydedildi.')
 })}
 // Silme geri alınamaz: kullanıcı adını yazmadan buton açılmaz, sunucu da aynı adı yeniden denetler.
 function remove(){perform(async()=>{
  const data=await request('/api/collection/accounts/delete',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user_id:account.user_id,username:typed.trim()})})
  setRemoving(false);setTyped('');setAccount(null);setDraft(null);setUsername('');setNotice(`@${data.username} hesabı silindi. Bu e-posta adresiyle yeniden kayıt olunabilir.`)
 })}
 const typedOk=account&&typed.trim().toLowerCase()===account.username
 const changed=account&&Object.keys(labels).some(k=>account[k]!==draft[k])
 const changes=account?Object.entries(labels).filter(([k])=>account[k]!==draft[k]):[]
 const disabling=Boolean(account&&draft?.disabled&&!account.disabled)
 return <section className="independent-account-controls" aria-label="Hesap yönetimi">
  <form className="independent-activity-filters" onSubmit={lookup}>
   <label>Kullanıcı adı<input required maxLength={30} value={username} disabled={busy} onChange={e=>{setUsername(e.target.value);setAccount(null);setDraft(null);setConfirm(false);setRemoving(false);setNotice('')}}/></label>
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
    <div className="admin-account-delete">
     <div><strong>Hesabı sil</strong><p className="admin-hint">Hesap, içerikleri, tepkileri, arkadaşlıkları, bildirimleri, profil fotoğrafı ve özetleri kalıcı olarak silinir. Başkalarının içeriklerine yazdığı yorumlar “Silinmiş hesap” adıyla kalır. Bu işlem geri alınamaz. Aynı e-posta adresiyle yeniden kayıt olunabilir.</p></div>
     <button type="button" className="btn-cancel admin-delete-open" disabled={busy} onClick={()=>{setTyped('');setNotice('');setRemoving(true)}}><Trash2 aria-hidden="true"/>Hesabı sil</button>
    </div>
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
  {removing&&account&&<dialog ref={removeDialog} className="delete-dialog" aria-labelledby="admin-account-delete-title" onCancel={e=>{e.preventDefault();if(!busy)setRemoving(false)}}>
   <span className="delete-dialog-symbol" aria-hidden="true"><Trash2/></span>
   <h2 id="admin-account-delete-title">@{account.username} hesabı kalıcı olarak silinsin mi?</h2>
   <p className="admin-hint">Bütün içerikleri, tepkileri, arkadaşlıkları ve bildirimleri silinir. Başkalarının içeriklerine yazdığı yorumlar “Silinmiş hesap” adıyla kalır. Bu işlem geri alınamaz.</p>
   <form className="admin-delete-confirm" onSubmit={e=>{e.preventDefault();if(typedOk&&!busy)remove()}}>
    <label>Onaylamak için kullanıcı adını yaz: <strong>{account.username}</strong><input ref={typedInput} value={typed} maxLength={30} autoComplete="off" spellCheck={false} disabled={busy} onChange={e=>setTyped(e.target.value)}/></label>
    <div className="modal-actions">
     <button type="button" className="btn-cancel" disabled={busy} onClick={()=>setRemoving(false)}>Vazgeç</button>
     <button type="submit" className="btn-danger" disabled={busy||!typedOk}>{busy?'Siliniyor…':'Hesabı kalıcı olarak sil'}</button>
    </div>
   </form>
  </dialog>}
 </section>
}
