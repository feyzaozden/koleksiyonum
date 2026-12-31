import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('monthly letters: 12:00 cutoff, counts, once per user, opt-out, bell and API',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const tokens=['a','b','c','d','e'].map(c=>c.repeat(64)),ids=[]
  for(let n=0;n<5;n++){
   const id=(await db.query("INSERT INTO accounts.users(email,email_verified_at,created_at) VALUES($1,now(),'2024-11-01') RETURNING id",[`letter${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,`letter${n}`])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[createHash('sha256').update(tokens[n]).digest('hex'),id])
  }
  const [a,b,c,d,e]=ids
  await db.query("UPDATE accounts.users SET disabled_at=now() WHERE id=$1",[d])
  await db.query("UPDATE collection.profiles SET letter_mode='off' WHERE id=$1",[e])
  for(const friend of [b,c])await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted')",[a,friend])
  const add=async(user,category,title,status,extra={})=>{
   const cols=['user_id','category','title','status',...Object.keys(extra)],vals=[user,category,title,status,...Object.values(extra)]
   return (await db.query(`INSERT INTO collection.items(${cols.join(',')}) VALUES(${cols.map((_,i)=>'$'+(i+1)).join(',')}) RETURNING id,finished_at`,vals)).rows[0]
  }
  const old={added_at:'2024-11-01T10:00:00+03:00'}
  const film=await add(a,'film','Perfect Days','bitti',{...old,end_date:'2024-12-10',rating:9})
  assert.ok(film.finished_at,'marking finished records the moment')
  await add(a,'kitap','Uzun kitap','bitti',{...old,start_date:'2024-12-01',end_date:'2024-12-20',rating:7})
  await add(a,'dizi','Son gün dizisi','bitti',{...old,end_date:'2024-12-31'})
  await add(a,'film','Kasım filmi','bitti',{...old,end_date:'2024-11-30'})
  const late=await add(a,'film','Öğleden sonra','bitti',{...old,end_date:'2024-12-31'})
  await db.query("UPDATE collection.items SET finished_at='2024-12-31T13:00:00+03:00' WHERE id=$1",[late.id])
  const old_record=await add(a,'film','Eski kayıt','bitti',{added_at:'2024-12-03T10:00:00+03:00'})
  await db.query('UPDATE collection.items SET finished_at=NULL WHERE id=$1',[old_record.id])
  // Şarkıların durumu yok: bitirilen ya da bekleyen sayılmaz, eklenen şarkı ayrıca sayılır.
  await add(a,'muzik','Yeni şarkı','bekliyor',{added_at:'2024-12-04T10:00:00+03:00'})
  for(const title of ['Dune','Bekleyen 2','Bekleyen 3'])await add(a,'film',title,'bekliyor',old)
  await add(a,'kitap','Bekleyen kitap','bekliyor',{added_at:'2024-12-15T10:00:00+03:00'})
  await add(a,'film','Geçen yılın filmi','bitti',{...old,end_date:'2023-12-15',rating:8})
  for(const friend of [b,c])await add(friend,'film','Dune','bekliyor',{added_at:'2024-12-05T10:00:00+03:00'})
  // Durum bitti'den çıkınca bitirme anı silinir.
  const undone=await add(a,'film','Vazgeçilen','bitti',old)
  await db.query("UPDATE collection.items SET status='devam' WHERE id=$1",[undone.id])
  assert.equal((await db.query('SELECT finished_at FROM collection.items WHERE id=$1',[undone.id])).rows[0].finished_at,null)

  const deliver=async at=>(await db.query('SELECT collection.deliver_letters_at($1) AS n',[at])).rows[0].n
  assert.equal(await deliver('2024-12-31T11:59:00+03:00'),0)
  assert.equal(await deliver('2024-12-31T12:00:00+03:00'),3) // a, b, c; d disabled, e opted out
  assert.equal(await deliver('2024-12-31T12:01:00+03:00'),0)
  assert.equal(await deliver('2025-01-02T10:00:00+03:00'),0)
  const letters=(await db.query('SELECT user_id,period::text,data FROM collection.letters ORDER BY user_id')).rows
  assert.deepEqual(letters.map(l=>l.user_id).sort(),[a,b,c].sort())
  const data=letters.find(l=>l.user_id===a).data
  assert.equal(data.period,'2024-12')
  assert.deepEqual(data.finished,{total:4,film:2,dizi:1,kitap:1})
  assert.equal(data.previous_total,1)
  assert.equal(data.added,2);assert.equal(data.songs,1)
  assert.equal(data.top.title,'Perfect Days');assert.equal(data.top.rating,9)
  assert.equal(data.longest.title,'Uzun kitap');assert.equal(data.longest.days,20)
  assert.deepEqual({...data.friends_top},{title:'Dune',category:'film',people:2,own_status:'bekliyor'})
  assert.equal(data.waiting_total,4);assert.equal(data.waiting.length,3)
  assert.equal(data.last_year.title,'Geçen yılın filmi')
  const quiet=letters.find(l=>l.user_id===b).data
  assert.equal(quiet.finished.total,0);assert.equal(quiet.waiting_total,1)
  // Bir sonraki ayın mektubu: 12:00'den sonra bitirilen burada sayılır.
  assert.equal(await deliver('2025-01-31T12:00:00+03:00'),3)
  const january=(await db.query("SELECT data FROM collection.letters WHERE user_id=$1 AND period='2025-01-01'",[a])).rows[0].data
  assert.equal(january.finished.total,1);assert.equal(january.previous_total,4)
  // Kayıtlardan 3 gün sonra artık geçmiş ayın mektubu hazırlanmaz.
  await db.exec("DELETE FROM collection.letters WHERE period='2025-01-01'")
  assert.equal(await deliver('2025-02-03T12:00:00+03:00'),0)

  await db.exec('SET ROLE collection_app')
  await assert.rejects(db.query("SELECT collection.deliver_letters_at(now())"),/permission denied/)
  await assert.rejects(db.query("SELECT collection.letter_data($1,'2024-12-01')",[a]),/permission denied/)
  assert.equal((await db.query('SELECT collection.deliver_due_letters() AS n')).rows[0].n>=0,true)
  // Test bir ayın son günü 12:00'den sonra çalışırsa o ayın gerçek mektubu da oluşur; aşağıdaki kontroller 2024 mektubuna bakar.
  await db.exec("RESET ROLE; DELETE FROM collection.letters WHERE period>='2026-01-01'; SET ROLE collection_app")
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/`
  const call=async(group,op,data={},user=0,origin='https://test.example')=>{
   const read=['latest','get','settings','list','count','target'].includes(op)
   const response=await fetch(base+group+'/'+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:response.status,...await response.json()}
  }
  assert.equal((await fetch(base+'letters/latest')).status,401)
  const latest=await call('letters','latest')
  assert.equal(latest.status,200,JSON.stringify(latest));assert.equal(latest.letter.period,'2024-12');assert.equal(latest.letter.opened_at,null)
  const feed=await call('notifications','list')
  const notice=feed.entries.find(n=>n.kind==='letter')
  assert.equal(notice.period,'2024-12');assert.equal(notice.letter_id,latest.letter.id);assert.equal(feed.unread,1)
  assert.deepEqual(await call('notifications','target',{id:notice.id}),{status:200,kind:'letter',letter_id:latest.letter.id})
  assert.equal((await call('letters','get',{id:latest.letter.id},1)).status,404)
  assert.equal((await call('letters','open',{id:latest.letter.id},0,'https://evil.test')).status,403)
  const opened=await call('letters','open',{id:latest.letter.id})
  assert.equal(opened.status,200);assert.ok(opened.letter.opened_at)
  assert.equal((await call('notifications','count')).unread,0)
  assert.equal((await call('letters','get',{id:latest.letter.id})).letter.data.finished.total,4)
  assert.equal((await call('letters','settings')).mode,'both')
  assert.equal((await call('letters','settings-save',{mode:'never'})).status,400)
  assert.equal((await call('letters','settings-save',{mode:'site',extra:1})).status,400)
  assert.equal((await call('letters','settings-save',{mode:'off'})).mode,'off')
  assert.equal((await call('letters','settings')).mode,'off')
  assert.equal((await call('letters','delete',{id:'1'})).status,404)
 }finally{
  await new Promise(resolve=>app?app.close(resolve):resolve())
  await db.close()
 }
})
