import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createRequire } from 'node:module'
const sharp=createRequire(new URL('../backend/package.json',import.meta.url))('sharp')
import { createApp } from '../backend/src/app.js'

test('playlists enforce ownership, private visibility, cover access, revisions, membership and non-destructive deletion',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const tokens=['a','b'].map(c=>c.repeat(64)),ids=[],hashes=tokens.map(t=>createHash('sha256').update(t).digest('hex'))
  for(let n=0;n<2;n++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`playlist${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,'playlist'+n])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[hashes[n],id])
  }
  const songs=[]
  for(const [n,category] of [[0,'muzik'],[0,'muzik'],[1,'muzik'],[0,'kitap']]){
   const r=await db.query('SELECT collection.write_own_item($1,NULL,NULL,$2) AS item',[hashes[n],JSON.stringify({category,title:'Entry '+songs.length,creator:'Artist',status:'bekliyor'})]);songs.push(r.rows[0].item)
  }
  await db.exec('SET ROLE collection_app')
  await assert.rejects(db.query('SELECT * FROM collection.playlists'))
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/playlists/`
  const call=async(op,data={},user=0,origin='https://test.example')=>{
   const read=['list','songs','get'].includes(op)
   const r=await fetch(base+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:r.status,...await r.json()}
  }
  assert.equal((await fetch(base+'list')).status,401)
  assert.equal((await call('create',{name:'List'},0,'https://evil.test')).status,403)
  assert.equal((await call('create',{name:'List',owner_id:ids[1]})).status,400)
  assert.equal((await call('create',{name:' '})).status,400)
  let p=(await call('create',{name:'Road',description:'Description'})).playlist
  assert.ok(p.id);assert.equal(p.image,undefined)
  assert.equal((await call('get',{id:p.id},1)).status,403)
  assert.equal((await call('list',{user_id:ids[0]},1)).status,403)
  assert.equal((await call('songs',{user_id:ids[0]},1)).status,403)
  assert.equal((await call('edit',{id:p.id,revision:1,name:'Stolen'},1)).status,404)
  assert.equal((await call('add',{id:p.id,revision:p.revision,item_id:songs[2].id})).status,404)
  assert.equal((await call('add',{id:p.id,revision:p.revision,item_id:songs[3].id})).status,404)
  p=(await call('add',{id:p.id,revision:p.revision,item_id:songs[0].id})).playlist
  assert.equal((await call('edit',{id:p.id,revision:1,name:'Old'})).status,409)
  p=(await call('add',{id:p.id,revision:p.revision,item_id:songs[0].id})).playlist
  p=(await call('add',{id:p.id,revision:p.revision,item_id:songs[1].id})).playlist
  let detail=await call('get',{id:p.id});assert.equal(detail.items.length,2);assert.deepEqual(detail.items.map(i=>i.id_text),songs.slice(0,2).map(i=>i.id))
  const image=await sharp({create:{width:20,height:30,channels:3,background:'#336699'}}).png().toBuffer()
  const cover=async(method,user=0,body=image,revision=p.revision)=>fetch(base+'cover?id='+p.id+'&revision='+revision,{method,headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:'https://test.example','Content-Type':'image/png'},body:method==='PUT'?body:undefined})
  assert.equal((await cover('PUT',1)).status,403)
  assert.equal((await cover('PUT',0,Buffer.from('not image'))).status,400)
  assert.equal((await cover('PUT')).status,200)
  p=(await call('get',{id:p.id})).playlist;assert.equal(p.has_cover,true);assert.equal(p.image,undefined)
  const photo=await cover('GET');assert.equal(photo.headers.get('content-type'),'image/webp');assert.equal((await sharp(Buffer.from(await photo.arrayBuffer())).metadata()).width,512)
  assert.equal((await cover('GET',1)).status,403)
  await db.exec('RESET ROLE');await db.query('UPDATE collection.profiles SET is_public=true WHERE id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('get',{id:p.id},1)).status,200);assert.equal((await cover('GET',1)).status,200)
  assert.equal((await cover('PUT',1)).status,404)
  assert.equal((await call('delete',{id:p.id,revision:p.revision},1)).status,404)
  await db.exec('RESET ROLE');await db.query('UPDATE collection.profiles SET is_public=false WHERE id=$1',[ids[0]]);await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted',now())",ids);await db.exec('SET ROLE collection_app')
  assert.equal((await call('get',{id:p.id},1)).status,200)
  await db.exec('RESET ROLE');await db.query('DELETE FROM collection.friendships WHERE requester_id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('get',{id:p.id},1)).status,403)
  assert.equal((await cover('DELETE')).status,200);p=(await call('get',{id:p.id})).playlist;assert.equal(p.has_cover,false)
  p=(await call('remove',{id:p.id,revision:p.revision,item_id:songs[0].id})).playlist
  assert.equal((await call('get',{id:p.id})).items.length,1)
  assert.equal((await call('songs')).total,2)
  assert.equal((await call('delete',{id:p.id,revision:p.revision})).status,200)
  assert.equal((await call('songs')).total,2);assert.equal((await call('get',{id:p.id})).status,404)
  await db.exec('RESET ROLE');assert.equal((await db.query('SELECT count(*)::int AS n FROM collection.playlist_items')).rows[0].n,0)
 }finally{if(app){app.closeAllConnections();await new Promise(resolve=>app.close(resolve))}await db.close()}
})
