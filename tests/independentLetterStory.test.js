import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

// Hikâye sahnelerinin verisi: tam listeler, takvim, puan özeti ve arkadaş bilgileri.
// Beğeni bildirimleri "şimdi" zamanlı oluştuğu için içinde bulunulan mektup ayı kullanılır.
test('letter story data: full lists, calendar, ratings and social',async()=>{
 const db=new PGlite()
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const ids=[]
  for(const name of ['Ece','Mert','Zeynep']){
   const id=(await db.query("INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id",[name.toLowerCase()+'@example.test'])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$3)',[id,name.toLowerCase(),name])
  }
  const [me,mert,zeynep]=ids
  const add=async(user,category,title,status,extra={})=>{
   const cols=['user_id','category','title','status',...Object.keys(extra)],vals=[user,category,title,status,...Object.values(extra)]
   return (await db.query(`INSERT INTO collection.items(${cols.join(',')}) VALUES(${cols.map((_,i)=>'$'+(i+1)).join(',')}) RETURNING id`,vals)).rows[0].id
  }
  const today=(await db.query("SELECT (now() AT TIME ZONE 'Europe/Istanbul')::date AS d")).rows[0].d
  const old={added_at:'2024-01-10T10:00:00+03:00'}
  const war=await add(me,'kitap','Savaş ve Barış','devam',{...old,start_date:'2024-01-12'})
  await db.query("UPDATE collection.items SET status='bitti',rating=9 WHERE id=$1",[war])
  const days=(await db.query("SELECT (now() AT TIME ZONE 'Europe/Istanbul')::date-'2024-01-12'::date+1 AS n")).rows[0].n
  await add(me,'film','Perfect Days','bitti',{...old,rating:10})
  await add(me,'film','Dune','bitti',{...old,rating:7})
  const bear=await add(me,'dizi','The Bear','devam',{...old,progress:{season:2,seasons:3,position:4}})
  await add(me,'kitap','Suç ve Ceza','devam',{...old,start_date:'2024-02-01'}) // eski başlangıç: yalnızca "devam edenler"de
  await add(me,'film','Past Lives','bekliyor')
  await add(me,'muzik','Kind of Blue','bekliyor',{creator:'Miles Davis'})
  // Arkadaşlar: biri bu ay arkadaş oldu, beğendi ve yorum yaptı; kendi yorumum sayılmaz.
  await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted',now()),($1,$3,'accepted','2024-01-01')",[me,mert,zeynep])
  await db.query('INSERT INTO collection.item_reactions(item_id,voter_id,reaction) VALUES($1,$2,1),($3,$4,1)',[bear,mert,war,zeynep])
  await db.query("INSERT INTO collection.comments(item_id,author_id,body) VALUES($1,$2,'Harika'),($1,$3,'Katılıyorum'),($1,$4,'Teşekkürler'),($5,$2,'Güzel')",[bear,mert,zeynep,me,war])

  const period=(await db.query(`SELECT CASE WHEN now()>=collection.letter_cutoff(m) THEN (m+interval '1 month')::date ELSE m END AS p
   FROM (SELECT date_trunc('month',now() AT TIME ZONE 'Europe/Istanbul')::date AS m) x`)).rows[0].p
  const data=(await db.query('SELECT collection.letter_data($1,$2) AS d',[me,period])).rows[0].d

  assert.deepEqual(data.finished_items.map(i=>i.title).sort(),['Dune','Perfect Days','Savaş ve Barış'])
  const book=data.finished_items.find(i=>i.title==='Savaş ve Barış')
  assert.equal(book.rating,9);assert.equal(book.days,days);assert.ok(book.day)
  // Savaş ve Barış geçen yıl başlamıştı: bu ay bitti ama "başladıkların"da yok.
  assert.deepEqual(data.started_items.map(i=>i.title),['The Bear'])
  assert.deepEqual(data.started_items.find(i=>i.title==='The Bear').progress,{season:2,seasons:3,position:4})
  assert.equal(data.ongoing_total,2)
  assert.deepEqual(data.ongoing.map(i=>i.title).sort(),['Suç ve Ceza','The Bear'])
  assert.deepEqual(data.added_items.map(i=>i.title),['Past Lives'])
  assert.deepEqual(data.added_songs.map(i=>[i.title,i.creator]),[['Kind of Blue','Miles Davis']])
  assert.equal(data.ratings.count,3);assert.equal(Number(data.ratings.average),9) // (9+10+7)/3 = 8.67 → 9
  assert.equal(data.lowest.title,'Dune');assert.equal(data.top.title,'Perfect Days')
  const day=Number(String(today instanceof Date?today.toISOString():today).slice(8,10))
  const mark=data.calendar.find(d=>d.day===day)||data.calendar.at(-1)
  assert.equal(data.calendar.reduce((n,d)=>n+d.finished,0),3)
  assert.equal(data.calendar.reduce((n,d)=>n+d.started,0),1)
  assert.ok(mark.finished>=1)
  assert.equal(data.social.likes,2)
  assert.equal(data.social.comments,3)
  assert.deepEqual(data.social.top_item,{title:'The Bear',comments:2})
  assert.equal(data.social.friends_total,1);assert.deepEqual(data.social.friends,['Mert'])
  // Eski alanlar da yerinde: e-posta ve önceki mektuplar bunlarla çalışır.
  assert.equal(data.finished.total,3);assert.equal(data.started.total,1);assert.equal(data.added,1);assert.equal(data.songs,1)
 }finally{await db.close()}
})
