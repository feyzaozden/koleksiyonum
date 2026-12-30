import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('favorites enforce four per owner, idempotence, session/CSRF, ownership and profile visibility without deleting items',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const tokens=['a','b'].map(c=>c.repeat(64)),hashes=tokens.map(t=>createHash('sha256').update(t).digest('hex')),ids=[],items=[]
  for(let n=0;n<2;n++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`favorite${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,'favorite'+n])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[hashes[n],id])
   const group=[]
   for(let i=0;i<5;i++)group.push((await db.query('SELECT collection.write_own_item($1,NULL,NULL,$2) AS item',[hashes[n],JSON.stringify({category:'film',title:'Film '+i,status:'bekliyor'})])).rows[0].item)
   items.push(group)
  }
  await db.exec('SET ROLE collection_app')
  await assert.rejects(db.query('UPDATE collection.items SET featured_at=now()'))
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/favorites/`
  const call=async(op,data={},user=0,origin='https://test.example')=>{
   const read=op==='list',r=await fetch(base+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:r.status,...await r.json()}
  }
  assert.equal((await fetch(base+'list')).status,401)
  assert.equal((await call('add',{item_id:items[0][0].id},0,'https://evil.test')).status,403)
  assert.equal((await call('add',{item_id:items[0][0].id,user_id:ids[1]})).status,400)
  assert.equal((await call('add',{item_id:'-1'})).status,400)
  assert.equal((await call('add',{item_id:items[1][0].id})).status,404)
  assert.equal((await call('remove',{item_id:items[1][0].id})).status,404)
  const results=await Promise.all(items[0].map(item=>call('add',{item_id:item.id})))
  assert.equal(results.filter(r=>r.status===200).length,4)
  assert.equal(results.filter(r=>r.status===409).length,1)
  let favorites=(await call('list')).items
  assert.equal(favorites.length,4);assert.equal(new Set(favorites.map(i=>i.category)).size,1)
  const first=results.find(r=>r.status===200).item
  const repeat=await call('add',{item_id:first.id})
  assert.equal(repeat.item.revision,first.revision);assert.equal(repeat.item.featured_at,first.featured_at)
  assert.equal((await call('list',{user_id:ids[0]},1)).status,403)
  await db.exec('RESET ROLE');await db.query('UPDATE collection.profiles SET is_public=true WHERE id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  const publicList=await call('list',{user_id:ids[0]},1)
  assert.equal(publicList.items.length,4);assert.equal(publicList.items[0].user_id,undefined)
  await db.exec('RESET ROLE');await db.query('UPDATE collection.profiles SET is_public=false WHERE id=$1',[ids[0]]);await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'pending')",ids);await db.exec('SET ROLE collection_app')
  assert.equal((await call('list',{user_id:ids[0]},1)).status,403)
  await db.exec('RESET ROLE');await db.query("UPDATE collection.friendships SET status='accepted',accepted_at=now() WHERE requester_id=$1",[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('list',{user_id:ids[0]},1)).status,200)
  await db.exec('RESET ROLE');await db.query('DELETE FROM collection.friendships WHERE requester_id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('list',{user_id:ids[0]},1)).status,403)
  const removed=await call('remove',{item_id:first.id});assert.equal(removed.item.featured_at,null)
  assert.equal((await call('remove',{item_id:first.id})).item.revision,removed.item.revision)
  favorites=(await call('list')).items;assert.equal(favorites.length,3)
  assert.equal((await call('add',{item_id:results.find(r=>r.status===409)?items[0][results.findIndex(r=>r.status===409)].id:first.id})).status,200)
  assert.equal((await call('add',{item_id:items[1][0].id},1)).status,200)
  await db.exec('RESET ROLE')
  assert.equal((await db.query('SELECT count(*)::int AS n FROM collection.items WHERE user_id=$1',[ids[0]])).rows[0].n,5)
  await db.query('DELETE FROM collection.items WHERE id=$1',[(await call('list')).items[0].id])
  await db.exec('SET ROLE collection_app');assert.equal((await call('list')).items.length,3)
  // Aynı film iki dildeki adıyla kayıtlıysa, yer varken bile iki kez favori olamaz.
  await db.exec('RESET ROLE')
  const shown=(await db.query('SELECT id,category,title,year FROM collection.items WHERE user_id=$1 AND featured_at IS NOT NULL LIMIT 1',[ids[0]])).rows[0]
  const twin=(await db.query("INSERT INTO collection.items(user_id,category,title,status) VALUES($1,$2,'Other language title','bitti') RETURNING id,category,title,year",[ids[0],shown.category])).rows[0]
  for(const i of [shown,twin]) await db.query('INSERT INTO collection.catalog_matches(item_id,category,title,year,tmdb) VALUES($1,$2,$3,$4,603)',[i.id,i.category,i.title,i.year])
  await db.exec('SET ROLE collection_app')
  const duplicate=await call('add',{item_id:String(twin.id)})
  assert.equal(duplicate.status,409);assert.match(duplicate.error,/zaten favorilerinde/)
  await db.exec('RESET ROLE');await db.query('UPDATE accounts.users SET disabled_at=now() WHERE id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('list')).status,401)
 }finally{if(app){app.closeAllConnections();await new Promise(resolve=>app.close(resolve))}await db.close()}
})
