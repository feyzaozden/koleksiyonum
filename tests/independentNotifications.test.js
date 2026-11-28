import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { notificationText } from '../src/independent/notificationClient.js'

test('notification wording never identifies reaction actors and explains each event',()=>{
 assert.equal(notificationText({kind:'reaction',title:'Film',reaction:1,username:'must_not_show'}),'Bir kişi, “Film” içeriğini beğendi.')
 assert.match(notificationText({kind:'comment',title:'Film',username:null}),/^Bir kişi/)
 assert.match(notificationText({kind:'reply',title:'Film',username:'person'}),/@person.*yanıt/)
 assert.match(notificationText({kind:'friend_request',username:'person'}),/arkadaşlık isteği/)
})

test('notifications are atomic, recipient-owned, anonymous, deduplicated and access-aware',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
  const tokens=['a','b','c','d'].map(c=>c.repeat(64)),ids=[]
  for(let n=0;n<4;n++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`notify${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,`notify${n}`])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[createHash('sha256').update(tokens[n]).digest('hex'),id])
  }
  for(const n of [1,2])await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted')",[ids[0],ids[n]])
  await db.exec('DELETE FROM collection.notifications')
  await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'kitap','Test book')",[ids[0]])
  await db.exec('SET ROLE collection_app')
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/`
  const call=async(group,op,data={},user=0,origin='https://test.example')=>{
   const read=group==='notifications'?op!=='read':['list','mine','summary','connections'].includes(op)
   const response=await fetch(base+group+'/'+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:response.status,...await response.json()}
  }
  const list=user=>call('notifications','list',{},user)
  assert.equal((await fetch(base+'notifications/count')).status,401)
  await call('discussions','item_vote',{item_id:'1',reaction:1},1)
  let feed=await list(0)
  assert.equal(feed.status,200,JSON.stringify(feed));assert.equal(feed.unread,1);assert.equal(feed.entries.length,1)
  const reactionId=feed.entries[0].id
  assert.equal(feed.entries[0].username,null);assert.equal(feed.entries[0].profile_id,null);assert.ok(!JSON.stringify(feed).includes(ids[1]))
  assert.equal((await call('notifications','read',{id:reactionId},1)).status,404)
  assert.equal((await call('notifications','target',{id:reactionId},1)).status,404)
  assert.equal((await call('notifications','read',{id:reactionId},0,'https://evil.test')).status,403)
  const target=await call('notifications','target',{id:reactionId})
  assert.equal(target.item.title,'Test book');assert.equal((await list(0)).unread,1) // opening data alone doesn't mark read
  assert.equal((await call('notifications','read',{id:reactionId})).status,200)
  const readAt=(await list(0)).entries[0].read_at
  await call('discussions','item_vote',{item_id:'1',reaction:-1},1)
  await call('discussions','item_vote',{item_id:'1',reaction:null},1)
  await call('discussions','item_vote',{item_id:'1',reaction:1},1)
  feed=await list(0)
  assert.equal(feed.entries.length,1);assert.equal(feed.entries[0].id,reactionId);assert.equal(feed.entries[0].read_at,readAt);assert.equal(feed.unread,0)
  const root=(await call('discussions','add',{item_id:'1',body:'Anonymous author',anonymous:true},1)).entry.id
  const commentNotice=(await list(0)).entries.find(n=>n.kind==='comment')
  assert.equal(commentNotice.username,null);assert.equal(commentNotice.profile_id,null)
  const reply=(await call('discussions','add',{item_id:'1',body:'Anonymous reply',anonymous:true,parent_id:root},2)).entry.id
  const replyNotice=(await list(1)).entries.find(n=>n.kind==='reply')
  assert.equal(replyNotice.comment_id,reply);assert.equal(replyNotice.username,null)
  const focused=await call('notifications','target',{id:replyNotice.id},1)
  assert.equal(focused.comment_id,reply);assert.equal(focused.root.id,root);assert.equal(focused.root.profile_id,null)
  const commentPage=await call('discussions','list',{item_id:'1',...focused.cursor},1)
  assert.equal(commentPage.entries[0].id,reply)
  await call('discussions','comment_vote',{comment_id:root,reaction:-1},2)
  const commentVote=(await list(1)).entries.find(n=>n.kind==='comment_reaction')
  assert.equal(commentVote.username,null);assert.equal(commentVote.profile_id,null)
  await call('discussions','add',{item_id:'1',body:'Named reply',parent_id:root},0)
  assert.equal((await list(1)).entries.find(n=>n.kind==='reply'&&n.username==='notify0').profile_id,ids[0])
  const countBefore=(await list(0)).entries.length
  await call('discussions','add',{item_id:'1',body:'Self comment'},0)
  assert.equal((await list(0)).entries.length,countBefore)
  await call('discussions','delete',{comment_id:reply},0)
  assert.ok(!(await list(1)).entries.some(n=>n.id===replyNotice.id))
  assert.equal((await call('notifications','target',{id:replyNotice.id},1)).status,404)
  // Requests, acceptance and direct friendship on a public profile.
  await call('social','request',{user_id:ids[0]},3)
  const requestNotice=(await list(0)).entries.find(n=>n.kind==='friend_request')
  assert.equal(requestNotice.username,'notify3')
  await call('social','accept',{user_id:ids[3]},0)
  assert.ok(!(await list(0)).entries.some(n=>n.id===requestNotice.id))
  assert.equal((await list(3)).entries.find(n=>n.kind==='friend').username,'notify0')
  await call('social','privacy',{revision:1,is_public:true},3)
  await call('social','request',{user_id:ids[3]},2)
  assert.equal((await list(3)).entries.filter(n=>n.kind==='friend').length,2)
  await call('social','request',{user_id:ids[3]},2)
  assert.equal((await list(3)).entries.filter(n=>n.kind==='friend').length,2)
  // A former friend cannot use an old notification as a backdoor to a private comment.
  const oldNotice=(await list(1)).entries.find(n=>n.kind==='reply')
  await call('social','remove',{user_id:ids[1]},0)
  assert.equal((await list(1)).entries.length,0)
  assert.equal((await call('notifications','count',{},1)).unread,0)
  assert.equal((await call('notifications','target',{id:oldNotice.id},1)).status,403)
  await assert.rejects(db.query('SELECT * FROM collection.notifications'),/permission denied/)
  await assert.rejects(db.query('SELECT collection.notification_visible($1,$2,$3,$4)',[ids[1],1,null,'reply']),/permission denied/)
  // New feed pages are bounded, ordered and non-overlapping.
  for(let n=0;n<32;n++)assert.equal((await call('discussions','add',{item_id:'1',body:'Page '+n},2)).status,200)
  const first=await list(0),next=await call('notifications','list',{before_id:first.entries.at(-1).id})
  assert.equal(first.entries.length,30);assert.ok(next.entries.length>0)
  assert.equal(new Set([...first.entries,...next.entries].map(n=>n.id)).size,first.entries.length+next.entries.length)
  await db.exec('RESET ROLE')
  await db.query('DELETE FROM collection.items WHERE id=1')
  await db.exec('SET ROLE collection_app')
  assert.ok((await list(0)).entries.every(n=>n.item_id===null))
 }finally{if(app)await new Promise(resolve=>app.close(resolve));await db.close()}
})
