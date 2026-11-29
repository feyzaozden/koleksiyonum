import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { createMusicCatalog } from '../backend/src/music-catalog.js'
const recording='11111111-1111-4111-8111-111111111111',release='22222222-2222-4222-8222-222222222222'
function provider(){let calls=0;const catalog=createMusicCatalog({key:'fake-key',wait:async()=>{},fetchImpl:async url=>{
 calls++
 if(url.hostname==='musicbrainz.org'){
  const r={id:recording,title:'Song','artist-credit':[{name:'Artist'}],length:120000,releases:[{id:release,title:'Album',date:'2020-01-01'}]}
  return Response.json(url.pathname.includes('/recording/')?r:{recordings:[r]})
 }
 if(url.pathname.endsWith('/search'))return Response.json({nextPageToken:'next',items:[{id:{videoId:'abcdefghijk'},snippet:{title:'Video',channelTitle:'Channel'}}]})
 const id=url.searchParams.get('id')
 return Response.json({items:[{id,status:{embeddable:id!=='blocked0000',privacyStatus:'public'},snippet:{title:'Verified Video',channelTitle:'Verified Channel'}}]})
 }});return {catalog,calls:()=>calls}}
test('music sources validate embedding and release identity, cache searches separately from details',async()=>{
 const {catalog,calls}=provider()
 assert.equal((await catalog('youtube',{q:'abcdefghijk'})).results[0].title,'Video')
 assert.equal((await catalog('youtube',{id:'abcdefghijk'})).title,'Verified Video')
 await catalog('youtube',{q:'abcdefghijk'});assert.equal(calls(),2)
 await assert.rejects(catalog('youtube',{id:'blocked0000'}),{status:400})
 await assert.rejects(catalog('youtube',{id:'https://evil.test'}),{status:400})
 assert.equal((await catalog('musicbrainz',{q:'Artist'})).results[0].album,'Album')
 assert.equal((await catalog('musicbrainz',{id:recording,release_id:release})).creator,'Artist')
 await assert.rejects(catalog('musicbrainz',{id:recording,release_id:recording}),{status:400})
 await assert.rejects(createMusicCatalog({key:''})('youtube',{q:'song'}),{status:503})
})
test('music API protects ownership, metadata, duplicate quota rollback, revisions and playback privacy',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const tokens=['a','b'].map(c=>c.repeat(64)),ids=[]
  for(let n=0;n<2;n++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`music${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,'music'+n])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[createHash('sha256').update(tokens[n]).digest('hex'),id])
  }
  await db.exec('SET ROLE collection_app')
  const {catalog,calls}=provider()
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example',musicCatalog:catalog})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/music/`
  const call=async(op,data={},user=0,origin='https://test.example')=>{
   const read=['search','play'].includes(op)
   const response=await fetch(base+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:response.status,...await response.json()}
  }
  assert.equal((await fetch(base+'search?source=youtube&q=song')).status,401);assert.equal(calls(),0)
  assert.equal((await call('add',{source:'youtube',id:'abcdefghijk'},0,'https://evil.test')).status,403)
  assert.equal((await call('add',{source:'youtube',id:'abcdefghijk',title:'Forged'})).status,400)
  const created=await call('add',{source:'youtube',id:'abcdefghijk',rating:8,note:'Note'})
  assert.equal(created.status,201,JSON.stringify(created));let song=created.item
  assert.equal(song.title,'Verified Video');assert.equal(song.youtube_id,'abcdefghijk');assert.equal(song.category,'muzik')
  assert.equal((await call('add',{source:'youtube',id:'abcdefghijk'})).status,409)
  assert.equal((await call('play',{item_id:song.id},1)).status,403)
  assert.equal((await call('video',{item_id:song.id,revision:1,video_id:'zzzzzzzzzzz'},1)).status,404)
  assert.equal((await call('video',{item_id:song.id,revision:1,video_id:'blocked0000'})).status,400)
  const updated=await call('video',{item_id:song.id,revision:1,video_id:'zzzzzzzzzzz'})
  assert.equal(updated.status,200,JSON.stringify(updated));song=updated.item
  assert.equal(song.youtube_id,'zzzzzzzzzzz');assert.equal(song.youtube_source_id,'abcdefghijk')
  assert.equal((await call('edit',{item_id:song.id,revision:1,note:'Stale'})).status,409)
  const edited=await call('edit',{item_id:song.id,revision:song.revision,note:'New note',rating:9})
  assert.equal(edited.status,200);assert.equal(edited.item.title,'Verified Video');assert.equal(edited.item.note,'New note')
  const mb=await call('add',{source:'musicbrainz',id:recording,release_id:release})
  assert.equal(mb.status,201,JSON.stringify(mb));assert.equal(mb.item.album,'Album');assert.equal(mb.item.duration_ms,120000)
  assert.equal((await call('add',{source:'musicbrainz',id:recording,release_id:release})).status,409)
  assert.equal((await call('add',{source:'musicbrainz',id:recording,release_id:recording})).status,400)
  await db.exec('RESET ROLE')
  assert.equal((await db.query('SELECT used FROM collection.daily_item_usage WHERE user_id=$1',[ids[0]])).rows[0].used,2)
  await db.query('UPDATE collection.profiles SET is_public=true WHERE id=$1',[ids[0]])
  await db.exec('SET ROLE collection_app')
  const publicSong=await call('play',{item_id:song.id},1)
  assert.equal(publicSong.status,200);assert.equal(publicSong.item.own,false)
  assert.equal((await call('edit',{item_id:song.id,revision:3,note:'Not mine'},1)).status,404)
  await db.exec('RESET ROLE')
  await db.query('UPDATE collection.daily_item_usage SET used=100 WHERE user_id=$1',[ids[0]])
  await db.exec('SET ROLE collection_app')
  assert.equal((await call('add',{source:'youtube',id:'newvideo000'})).status,429)
 }finally{if(app)await new Promise(resolve=>app.close(resolve));await db.close()}
})
