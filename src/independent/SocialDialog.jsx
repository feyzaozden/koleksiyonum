import { useEffect, useRef, useState } from 'react'
import { request } from './client'
import { Check, MoreHorizontal, UserMinus, UserPlus } from 'lucide-react'
import { Avatar, Chip, SearchField } from '../components/ui'

// Keşfet: arkadaşlar, istekler ve kullanıcı arama. Bir kişiye basınca profili (#kesfet/<id>) açılır.
const api = (operation, data, signal) => request('/api/collection/social/' + operation + '?' + new URLSearchParams(data), signal)
export default function SocialDialog() {
  const locked = useRef(false), dialog = useRef(null), cancelButton = useRef(null)
  const [mode,setMode] = useState('friends'), [query,setQuery] = useState(''), [people,setPeople] = useState([])
  const [hasMore,setHasMore] = useState(false)
  const searching = query.trim().length >= 2
  const [page,setPage] = useState(0), [attempt,setAttempt] = useState(0), [busy,setBusy] = useState(false)
  const [loading,setLoading] = useState(false), [error,setError] = useState(''), [confirmError,setConfirmError] = useState('')
  const [menu,setMenu] = useState(null), [confirm,setConfirm] = useState(null)
  useEffect(() => {
    if (!menu) return
    const close = event => { if (!event.target.closest('.social-actions')) setMenu(null) }
    const escape = event => { if (event.key === 'Escape') setMenu(null) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [menu])
  useEffect(() => {
    if (!confirm) return
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    cancelButton.current?.focus()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [confirm])
  useEffect(() => {
    const controller = new AbortController()
    setError(''); setPeople([]); setMenu(null)
    setLoading(true)
    async function loadPeople() {
      if (searching) {
        const data = await api('search', { q:query.trim(), offset:page*30 }, controller.signal)
        return { rows:data.people, more:data.people.length === 30 }
      }
      const matches = []
      for (let offset = 0; matches.length <= (page + 1) * 30; offset += 30) {
        const data = await api('connections', { offset }, controller.signal)
        matches.push(...data.people.filter(person => mode === 'friends' ? person.relationship === 'accepted' : ['incoming','outgoing'].includes(person.relationship)))
        if (data.people.length < 30) break
      }
      return { rows:matches.slice(page*30,(page+1)*30), more:matches.length > (page+1)*30 }
    }
    const timer = setTimeout(() => {
      loadPeople()
        .then(({rows,more}) => { if (!controller.signal.aborted) { setPeople(rows); setHasMore(more) } })
        .catch(err => { if (!controller.signal.aborted) setError(err.message) })
        .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    },searching ? 350 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [mode,query,page,attempt,searching])
  async function act(operation, person) {
    if (locked.current) return
    locked.current = true; setBusy(true); setMenu(null)
    if (confirm) setConfirmError(''); else setError('')
    try {
      await request('/api/collection/social/'+operation,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user_id:person.id})})
      setConfirm(null); setConfirmError(''); setAttempt(value => value+1)
    } catch (err) {
      if (confirm) setConfirmError(err.message); else setError(err.message)
    }
    finally { locked.current = false; setBusy(false) }
  }
  const confirmName = confirm ? (confirm.display_name || confirm.username) : ''
  const confirmText = confirm ? {
    accepted: ['Arkadaşlıktan çıkar', confirmName + ' arkadaşlıktan çıkarılsın mı?', 'Arkadaş listenden kaldırılır. İstersen daha sonra yeniden arkadaşlık isteği gönderebilirsin.'],
    incoming: ['İsteği reddet', confirmName + ' adlı kişinin isteği reddedilsin mi?', 'İstek silinir. Bu kişi sana daha sonra yeniden istek gönderebilir.'],
    outgoing: ['İsteği geri çek', confirmName + ' adlı kişiye gönderilen istek geri çekilsin mi?', 'Gönderdiğin arkadaşlık isteği iptal edilir. İstersen daha sonra yeniden istek gönderebilirsin.'],
  }[confirm.relationship] : null
  return <section className="workspace-subpage social-dialog workspace-discover" aria-label="Keşfet">
    <div className="toolbar">
      <div className="chip-row" role="group" aria-label="Kişi listeleri">
        {[['friends','Arkadaşlar'],['requests','İstekler']].map(([key,label]) => <Chip key={key} selected={!searching && mode===key} onClick={() => {setMode(key);setQuery('');setPage(0)}}>{label}</Chip>)}
      </div>
      <SearchField className="toolbar-search" value={query} onChange={value => {setQuery(value);setPage(0)}} label="Kullanıcı ara" placeholder="Kullanıcı ara…" inputProps={{ maxLength: 30 }} />
    </div>
    {error && <p role="alert">{error} <button type="button" className="btn-cancel" disabled={busy} onClick={() => setAttempt(value => value+1)}>Tekrar dene</button></p>}
    {loading && <p role="status">Yükleniyor…</p>}
    {!loading && <><ul className="social-people">{people.map(person => <li key={person.id}>
      <button type="button" className="social-person" disabled={busy} onClick={() => { location.hash = 'kesfet/' + person.id }}>
        <Avatar className="discover-avatar" name={person.display_name || person.username} src={'/api/collection/social/photo?user_id='+encodeURIComponent(person.id)} />
        <span className="discover-identity"><strong>{person.display_name || person.username}</strong><span>@{person.username}</span></span>
      </button>
      <div className="social-actions" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null) }}>
        {person.relationship==='accepted' ? <span className="friend-badge"><Check aria-hidden="true" />Arkadaş</span>
          : person.relationship==='outgoing' ? <span className="status-badge is-bekliyor">İstek gönderildi</span>
          : <button type="button" className="btn-cancel" disabled={busy} onClick={() => act(person.relationship==='incoming'?'accept':'request',person)}>{person.relationship==='incoming' ? <><Check aria-hidden="true" />İsteği kabul et</> : <><UserPlus aria-hidden="true" />Arkadaş ekle</>}</button>}
        {person.relationship!=='none' && <>
          <button className="icon-button discover-more" type="button" disabled={busy} aria-label={(person.display_name || person.username)+' için arkadaşlık seçenekleri'} aria-haspopup="menu" aria-expanded={menu===person.id} onClick={() => setMenu(menu===person.id?null:person.id)}><MoreHorizontal aria-hidden="true" /></button>
          {menu===person.id && <div className="social-menu" role="menu"><button type="button" role="menuitem" className="discover-remove" onClick={() => {setConfirmError('');setConfirm(person);setMenu(null)}}><UserMinus aria-hidden="true" />{person.relationship==='accepted'?'Arkadaşlıktan çıkar':person.relationship==='incoming'?'İsteği reddet':'İsteği geri çek'}</button></div>}
        </>}
      </div>
    </li>)}</ul>{!people.length && !error && <p className="discover-empty">{searching ? 'Eşleşen kullanıcı bulunamadı.' : mode==='friends' ? 'Henüz arkadaşın yok.' : 'Bekleyen arkadaşlık isteği yok.'}</p>}
      {(page > 0 || hasMore) && <div className="social-pagination"><button type="button" className="btn-cancel" disabled={page===0||busy} onClick={() => setPage(value=>value-1)}>Önceki</button><button type="button" className="btn-cancel" disabled={!hasMore||busy} onClick={() => setPage(value=>value+1)}>Sonraki</button></div>}
    </>}
    {confirm && confirmText && <dialog ref={dialog} className="delete-dialog" aria-labelledby="social-confirm-title" aria-describedby="social-confirm-text" onCancel={event => { event.preventDefault(); if (!busy) { setConfirm(null); setConfirmError('') } }}>
      <span className="delete-dialog-symbol" aria-hidden="true"><UserMinus /></span>
      <h2 id="social-confirm-title">{confirmText[1]}</h2>
      <p id="social-confirm-text">{confirmText[2]}</p>
      {confirmError && <p role="alert" className="auth-error">{confirmError}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={() => { setConfirm(null); setConfirmError('') }}>Vazgeç</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={() => act('remove', confirm)}>{confirmText[0]}</button>
      </div>
    </dialog>}
  </section>
}
