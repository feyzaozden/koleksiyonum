import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('reactions and threaded comments preserve anonymity, friendship access and deletion rights',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const tokens=['a','b','c','d'].map(c=>c.repeat(64)),ids=[]
  for(let n=0;n<4;n++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`discussion${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name,is_public) VALUES($1,$2,$2,true)',[id,`discuss${n}`])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[createHash('sha256').update(tokens[n]).digest('hex'),id])
  }
  for(const n of [1,2])await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted',now())",[ids[0],ids[n]])
  for(const title of ['First','Other'])await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'film',$2)",[ids[0],title])
  await db.exec('SET ROLE collection_app')
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/discussions/`
  const call=async(op,data={},user=1,origin='https://test.example')=>{
   const read=['summary','list','mine'].includes(op)
   const res=await fetch(base+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:res.status,...await res.json()}
  }
  assert.equal((await fetch(base+'list?item_id=1')).status,401)
  assert.equal((await call('add',{item_id:'1',body:'CSRF'},1,'https://evil.test')).status,403)
  assert.equal((await call('add',{item_id:'1',body:'spoof',author_id:ids[0]})).status,400)
  assert.equal((await call('add',{item_id:'1',body:'public stranger'},3)).status,403)
  assert.equal((await call('list',{item_id:'1'},3)).status,403)
  assert.equal((await call('item_vote',{item_id:'1',reaction:1},3)).status,403)
  assert.equal((await call('item_vote',{item_id:'1',reaction:1},0)).status,400)
  assert.equal((await call('item_vote',{item_id:'1',reaction:2})).status,400)
  let votes=await call('item_vote',{item_id:'1',reaction:1})
  assert.equal(votes.status,200,JSON.stringify(votes));assert.equal(votes.entries[0].likes,1)
  await call('item_vote',{item_id:'1',reaction:1})
  votes=await call('item_vote',{item_id:'1',reaction:-1})
  assert.equal(votes.entries[0].likes,0);assert.equal(votes.entries[0].dislikes,1)
  votes=await call('summary',{item_ids:'1'},3)
  assert.equal(votes.entries[0].can_react,false);assert.equal(votes.entries[0].can_comment,false);assert.equal(votes.entries[0].my_reaction,null)
  assert.ok(!JSON.stringify(votes).includes(ids[1]))
  await call('item_vote',{item_id:'1',reaction:null})
  assert.equal((await call('summary',{item_ids:'1'})).entries[0].dislikes,0)
  for(const body of ['',' \n\t ','\u00a0\ufeff'])assert.equal((await call('add',{item_id:'1',body})).status,400)
  assert.equal((await call('add',{item_id:'1',body:'x',spoiler:'evet'})).status,400)
  const created=await call('add',{item_id:'1',body:'Anonim yorum',anonymous:true})
  assert.equal(created.entry.spoiler,false)
  assert.equal(created.status,200,JSON.stringify(created));const root=created.entry.id
  assert.equal(created.entry.profile_id,null);assert.equal(created.entry.username,null);assert.equal(created.entry.own,true)
  let listed=await call('list',{item_id:'1'},0)
  assert.equal(listed.entries[0].can_delete,true);assert.equal(listed.entries[0].own,false)
  assert.ok(!JSON.stringify(listed).includes(ids[1]));assert.ok(!JSON.stringify(listed).includes('discuss1'))
  const reply=await call('add',{item_id:'1',body:'Yanıt',parent_id:root},2)
  assert.equal(reply.status,200,JSON.stringify(reply));assert.equal(reply.entry.username,'discuss2')
  assert.equal((await call('add',{item_id:'2',body:'Wrong item',parent_id:root},2)).status,400)
  assert.equal((await call('add',{item_id:'1',body:'Nested',parent_id:reply.entry.id},2)).status,400)
  assert.equal((await call('comment_vote',{comment_id:root,reaction:1})).status,400)
  assert.equal((await call('comment_vote',{comment_id:root,reaction:1},3)).status,403)
  const reacted=await call('comment_vote',{comment_id:root,reaction:1},2)
  assert.equal(reacted.status,200,JSON.stringify(reacted));assert.equal(reacted.entry.likes,1);assert.equal(reacted.entry.profile_id,null)
  assert.equal((await call('delete',{comment_id:root},2)).status,404)
  const second=await call('add',{item_id:'1',body:'Second root',spoiler:true},0)
  assert.equal(second.entry.spoiler,true)
  const late=await call('add',{item_id:'1',body:'Late reply',parent_id:root},0)
  listed=await call('list',{item_id:'1'},0)
  assert.deepEqual(listed.entries.map(c=>c.id),[root,reply.entry.id,late.entry.id,second.entry.id])
  assert.equal((await call('summary',{item_ids:'1'},0)).entries[0].comments,4)
  await call('delete',{comment_id:root},0)
  listed=await call('list',{item_id:'1'},0)
  assert.ok(!listed.entries.some(c=>c.id===root));assert.ok(listed.entries.some(c=>c.id===reply.entry.id))
  assert.equal((await call('summary',{item_ids:'1'},0)).entries[0].comments,3)
  assert.equal((await call('add',{item_id:'1',body:'Deleted parent',parent_id:root})).status,400)
  assert.equal((await call('comment_vote',{comment_id:root,reaction:-1},2)).status,404)
  const own=await call('add',{item_id:'1',body:'Remove after unfriend',anonymous:true})
  await db.exec('RESET ROLE')
  await db.query('DELETE FROM collection.friendships WHERE recipient_id=$1',[ids[1]])
  await db.exec('SET ROLE collection_app')
  assert.equal((await call('list',{item_id:'1'})).status,403)
  assert.ok((await call('mine')).entries.some(c=>c.id===own.entry.id))
  assert.equal((await call('delete',{comment_id:own.entry.id})).status,200)
  assert.ok(!(await call('mine')).entries.some(c=>c.id===own.entry.id))
  for(const table of ['item_reactions','comments','comment_reactions'])await assert.rejects(db.query('SELECT * FROM collection.'+table),/permission denied/)
  await assert.rejects(db.query('SELECT collection.comment_view($1,$2,$3)',[ids[1],ids[0],root]),/permission denied/)
  await db.exec('RESET ROLE')
  // A thread bigger than one page is bounded and continues before the next root.
  const bigRoot=(await db.query('INSERT INTO collection.comments(item_id,author_id,body) VALUES(2,$1,$2) RETURNING id',[ids[0],'Long thread'])).rows[0].id
  await db.query("INSERT INTO collection.comments(item_id,author_id,parent_id,body) SELECT 2,$1,$2,'Reply '||n FROM generate_series(1,55) n",[ids[2],bigRoot])
  await db.query("INSERT INTO collection.comments(item_id,author_id,body) VALUES(2,$1,'Next thread')",[ids[0]])
  await db.exec('SET ROLE collection_app')
  const first=await call('list',{item_id:'2'},2)
  assert.equal(first.entries.length,50);assert.equal(first.has_more,true)
  const rest=await call('list',{item_id:'2',after_thread:first.after_thread,after_id:first.after_id},2)
  assert.equal(rest.entries.length,7);assert.equal(rest.has_more,false)
  assert.equal(new Set([...first.entries,...rest.entries].map(c=>c.id)).size,57)
  await db.exec('RESET ROLE')
  await db.query('UPDATE collection.profiles SET is_public=false WHERE id=$1',[ids[0]])
  await db.exec('SET ROLE collection_app')
  assert.deepEqual((await call('summary',{item_ids:'1'},3)).entries,[])
  await db.exec('RESET ROLE')
  await db.query('UPDATE accounts.auth_limits SET attempts=100 WHERE bucket=$1',['discussion:'+ids[2]])
  await db.exec('SET ROLE collection_app')
  assert.equal((await call('add',{item_id:'1',body:'Limit'},2)).status,429)
 }finally{if(app)await new Promise(resolve=>app.close(resolve));await db.close()}
})
