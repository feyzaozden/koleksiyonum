import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { sendLetterEmails } from '../backend/src/letters.js'
import { buildLetterEmail } from '../backend/src/letter-mail.js'

test('letter e-mail wording: subject, started items, unsubscribe link, escaping',()=>{
 const data={finished:{total:3,film:2,dizi:0,kitap:1},started:{total:2,film:0,dizi:1,kitap:1},added:6,songs:4,top:{title:'<Perfect Days>',rating:10}}
 const tr=buildLetterEmail({name:'Ece',period:'2026-12',data,lang:'tr',openUrl:'https://x.test/open',unsubscribeUrl:'https://x.test/u?token=1'})
 assert.equal(tr.subject,'Aralık mektubun geldi: 3 içerik bitirdin')
 assert.match(tr.text,/Aralık'ta 3 içerik bitirdin: 2 film ve 1 kitap\./)
 assert.match(tr.text,/2 içeriğe başladın: 1 dizi ve 1 kitap\./)
 assert.match(tr.text,/6 yeni içerik ve 4 şarkı ekledin/)
 assert.match(tr.html,/&lt;Perfect Days&gt;/);assert.ok(!tr.html.includes('<Perfect Days>'))
 assert.match(tr.html,/href="https:\/\/x\.test\/u\?token=1"/)
 const en=buildLetterEmail({name:'Ece',period:'2026-12',data:{finished:{total:0},started:{total:1,film:1},added:0,songs:0},lang:'en',openUrl:'o',unsubscribeUrl:'u',preview:true})
 assert.equal(en.subject,'[Sample] Your December letter has arrived')
 assert.match(en.text,/In December you started 1 item: 1 film\./)
})

test('letter e-mails: started items, quiet months skipped, one-click unsubscribe, admin preview',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const tokens=['a','b','c','d'].map(c=>c.repeat(64)),ids=[]
  for(let n=0;n<4;n++){
   const id=(await db.query("INSERT INTO accounts.users(email,email_verified_at,created_at) VALUES($1,now(),'2024-11-01') RETURNING id",[`mail${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,`mail${n}`])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[createHash('sha256').update(tokens[n]).digest('hex'),id])
  }
  const [a,,siteOnly,english]=ids // ikinci kişi: hiç içeriği yok (sessiz ay)
  await db.query("UPDATE collection.profiles SET letter_mode='site' WHERE id=$1",[siteOnly])
  await db.query("UPDATE collection.profiles SET lang='en' WHERE id=$1",[english])
  await db.query('INSERT INTO collection.admins(user_id) VALUES($1)',[a])
  const add=async(user,category,title,status,extra={})=>{
   const cols=['user_id','category','title','status',...Object.keys(extra)],vals=[user,category,title,status,...Object.values(extra)]
   return (await db.query(`INSERT INTO collection.items(${cols.join(',')}) VALUES(${cols.map((_,i)=>'$'+(i+1)).join(',')}) RETURNING id,started_at`,vals)).rows[0]
  }
  const old={added_at:'2024-11-01T10:00:00+03:00'}
  // Başlananlar: başlangıç tarihi bu ay olan "devam" ve "bitti" içerikler; "bekliyor" sayılmaz.
  const going=await add(a,'dizi','Başlanan dizi','devam',{...old,start_date:'2024-12-05'})
  assert.ok(going.started_at,'marking in progress records the moment')
  await add(a,'kitap','Başlanıp biten','bitti',{...old,start_date:'2024-12-02',end_date:'2024-12-09'})
  await add(a,'film','Eski başlangıç','devam',{...old,start_date:'2024-10-01'})
  const back=await add(a,'film','Geri alınan','devam',old)
  await db.query("UPDATE collection.items SET status='bekliyor' WHERE id=$1",[back.id])
  assert.equal((await db.query('SELECT started_at FROM collection.items WHERE id=$1',[back.id])).rows[0].started_at,null)
  for(const user of [siteOnly,english])await add(user,'film','Bir film','bitti',{...old,end_date:'2024-12-10'})
  assert.equal((await db.query("SELECT collection.deliver_letters_at('2024-12-31T12:00:00+03:00') AS n")).rows[0].n,4)
  const data=(await db.query('SELECT data FROM collection.letters WHERE user_id=$1',[a])).rows[0].data
  assert.deepEqual(data.started,{total:2,film:0,dizi:1,kitap:1})
  assert.equal(data.finished.total,1)
  // E-posta kuyruğu yalnızca son 3 günün mektuplarını alır: test için mektupları şimdiye taşı.
  await db.exec('UPDATE collection.letters SET created_at=now()')

  await db.exec('SET ROLE collection_app')
  const sent=[]
  const mail={allows:()=>true,async sendMessage(message){if(message.to==='mail3@example.test'&&sent.filter(m=>m.to===message.to).length===0){sent.push({...message,failed:true});throw new Error('provider down')}sent.push(message);return true}}
  const pool={query:(...args)=>db.query(...args)}
  const quietLog={error(){},log(){}}
  assert.equal(await sendLetterEmails(pool,mail,'https://test.example',quietLog),1) // a; english fails once; quiet and site-only skipped
  assert.equal(await sendLetterEmails(pool,mail,'https://test.example',quietLog),1) // english, second attempt
  assert.equal(await sendLetterEmails(pool,mail,'https://test.example',quietLog),0) // nothing twice
  const delivered=sent.filter(m=>!m.failed)
  assert.deepEqual(delivered.map(m=>m.to).sort(),['mail0@example.test','mail3@example.test'])
  const first=delivered.find(m=>m.to==='mail0@example.test')
  assert.match(first.subject,/^Aralık mektubun geldi/);assert.match(first.text,/2 içeriğe başladın/)
  assert.equal(first.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click')
  const link=first.headers['List-Unsubscribe'].slice(1,-1)
  assert.match(link,/^https:\/\/test\.example\/api\/collection\/letters\/unsubscribe\?token=[a-f0-9]{64}$/)
  assert.match(delivered.find(m=>m.to==='mail3@example.test').subject,/^Your December letter/)

  app=createApp(pool,{origin:'https://test.example'})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  let base=`http://127.0.0.1:${app.address().port}`
  const unsubscribe=link.replace('https://test.example',base)
  const asOwner=async sql=>{await db.exec('RESET ROLE');try{return (await db.query(sql[0],sql[1])).rows}finally{await db.exec('SET ROLE collection_app')}}
  const mode=async()=>(await asOwner(['SELECT letter_mode FROM collection.profiles WHERE id=$1',[a]]))[0].letter_mode
  // Bağlantıyı açmak (ya da bir bağlantı tarayıcısının açması) bir şey değiştirmez; onay sayfası gösterir.
  const getPage=await fetch(unsubscribe)
  assert.equal(getPage.status,200);assert.match(getPage.headers.get('content-type'),/text\/html/);assert.match(await getPage.text(),/<form method="post"/)
  assert.equal(await mode(),'both')
  // E-posta programının tek tıkla isteği: çerez ve Origin olmadan POST.
  const post=await fetch(unsubscribe,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'List-Unsubscribe=One-Click'})
  assert.equal(post.status,200);assert.equal(await mode(),'site')
  assert.equal((await fetch(base+'/api/collection/letters/unsubscribe?token='+'f'.repeat(64),{method:'POST'})).status,404)
  assert.equal((await fetch(base+'/api/collection/letters/unsubscribe?token=nope')).status,400)

  const call=async(op,data={},user=0)=>{
   const read=['latest','get','settings','preview'].includes(op)
   const response=await fetch(base+'/api/collection/letters/'+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:'https://test.example','Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:response.status,...await response.json()}
  }
  assert.deepEqual(await call('settings'),{status:200,mode:'site',lang:'tr',admin:true})
  assert.equal((await call('settings',{},1)).admin,false)
  assert.equal((await call('settings-save',{lang:'en'})).lang,'en')
  assert.equal((await call('settings-save',{lang:'de'})).status,400)
  assert.equal((await call('settings-save',{})).status,400)
  // Önizleme: yalnızca yönetici; kaydedilmez.
  const preview=await call('preview')
  assert.equal(preview.status,200);assert.equal(preview.letter.preview,true);assert.ok(preview.letter.data.finished)
  assert.equal((await call('preview',{},1)).status,403)
  const before=(await asOwner(['SELECT count(*)::int AS n FROM collection.letters']))[0].n
  assert.equal((await call('preview-mail')).status,503) // e-posta kapalı ortam
  const previews=[],realMail={allows:to=>to==='mail0@example.test',async sendMessage(message){if(!this.allows(message.to))return false;previews.push(message);return true}}
  await new Promise(resolve=>app.close(resolve))
  app=createApp(pool,{origin:'https://test.example',realMail})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  base=`http://127.0.0.1:${app.address().port}`
  const previewMail=await call('preview-mail')
  assert.equal(previewMail.status,200);assert.equal(previewMail.email,'mail0@example.test')
  assert.match(previews[0].subject,/^\[Sample\] Your/) // dil artık İngilizce
  assert.equal((await call('preview-mail',{},1)).status,403)
  assert.equal((await asOwner(['SELECT count(*)::int AS n FROM collection.letters']))[0].n,before)
 }finally{
  await new Promise(resolve=>app?app.close(resolve):resolve())
  await db.close()
 }
})
