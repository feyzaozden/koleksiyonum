import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('admins delete an account with everything it owns, and its e-mail can sign up again',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const f of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(f,dir),'utf8'))
  const ids=[],tokens=['a','b','c'].map(c=>c.repeat(64)),hashes=tokens.map(t=>createHash('sha256').update(t).digest('hex'))
  for(let i=0;i<3;i++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at,password_hash) VALUES($1,now(),$2) RETURNING id',[`remove${i}@example.test`,'test-hash'])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,'remove'+i])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[hashes[i],id])
  }
  await db.query('INSERT INTO collection.admins(user_id) VALUES($1)',[ids[0]])
  await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted'),($3,$2,'accepted')",[ids[0],ids[1],ids[2]])
  await db.query("INSERT INTO collection.profile_photos(user_id,image) VALUES($1,'\\x01')",[ids[1]])
  await db.exec('SET ROLE collection_app')
  const invoke=async(fn,args)=>(await db.query(`SELECT collection.${fn}(${args.map((_,i)=>'$'+(i+1)).join(',')}) AS result`,args)).rows[0].result
  const write=(user,data)=>invoke('write_own_item',[hashes[user],null,null,data])
  const discussion=(op,data,user)=>invoke('discussion',[hashes[user],op,data])
  await write(1,{category:'kitap',title:'Leaving book'})
  const other=await write(2,{category:'film',title:'Stays'})
  await discussion('add',{item_id:other.id,body:'Comment from the leaving account'},1)
  await discussion('add',{item_id:other.id,body:'Anonymous leaving comment',anonymous:true},1)
  await discussion('item_vote',{item_id:other.id,reaction:1},1)
  await db.exec('RESET ROLE')
  assert.ok(Number((await db.query('SELECT count(*) FROM collection.notifications WHERE owner_id=$1',[ids[2]])).rows[0].count)>0)

  app=createApp({query:(...a)=>db.query(...a)},{origin:'https://test.example'})
  await new Promise(r=>app.listen(0,'127.0.0.1',r))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/accounts/`
  const call=async(op,data,user=0,origin='https://test.example',method='POST')=>{
   const r=await fetch(base+op,{method,headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(data)})
   return {status:r.status,...await r.json()}
  }
  const target={user_id:ids[1],username:'remove1'}
  assert.equal((await call('delete',target,0,'https://test.example','GET')).status,405)
  assert.equal((await call('delete',target,0,'https://evil.test')).status,403)
  assert.equal((await call('delete',target,2)).status,403,'only admins can delete')
  assert.equal((await call('delete',{...target,revision:1})).status,400)
  assert.equal((await call('delete',{user_id:ids[0],username:'remove0'})).status,403,'an admin cannot delete an admin account')
  assert.equal((await call('delete',{...target,username:'remove2'})).status,409,'the typed username must match')
  assert.equal((await db.query('SELECT count(*) FROM accounts.users WHERE id=$1',[ids[1]])).rows[0].count,1)

  const done=await call('delete',{...target,username:' REMOVE1 '})
  assert.equal(done.status,200);assert.equal(done.deleted,true);assert.equal(done.username,'remove1')
  const left=async(sql)=>Number((await db.query(sql,[ids[1]])).rows[0].count)
  assert.equal(await left('SELECT count(*) FROM accounts.users WHERE id=$1'),0)
  assert.equal(await left('SELECT count(*) FROM collection.profiles WHERE id=$1'),0)
  assert.equal(await left('SELECT count(*) FROM collection.items WHERE user_id=$1'),0)
  assert.equal(await left('SELECT count(*) FROM collection.friendships WHERE requester_id=$1 OR recipient_id=$1'),0)
  assert.equal(await left('SELECT count(*) FROM collection.item_reactions WHERE voter_id=$1'),0)
  assert.equal(await left('SELECT count(*) FROM collection.profile_photos WHERE user_id=$1'),0)
  assert.equal(await left('SELECT count(*) FROM accounts.sessions WHERE user_id=$1'),0)
  assert.equal(await left('SELECT count(*) FROM collection.notifications WHERE actor_id=$1'),0)
  assert.equal(Number((await db.query('SELECT count(*) FROM collection.comments WHERE author_id IS NOT NULL')).rows[0].count),0,'its comments lose their author')
  const listed=await discussion('list',{item_id:other.id},2)
  assert.deepEqual(listed.entries.map(c=>[c.body,c.removed,c.anonymous,c.username,c.profile_id,c.own,c.can_delete]),[
   ['Comment from the leaving account',true,false,null,null,false,true],['Anonymous leaving comment',false,true,null,null,false,true]])
  assert.equal((await discussion('summary',{item_ids:[other.id]},2)).entries[0].comments,2)
  const answered=await discussion('add',{item_id:other.id,body:'Reply',parent_id:listed.entries[0].id},2);assert.equal(answered.entry.removed,false)
  assert.equal((await discussion('comment_vote',{comment_id:listed.entries[0].id,reaction:1},2)).entry.likes,1)
  // Other people keep their own content and friendships.
  assert.equal(Number((await db.query('SELECT count(*) FROM collection.items WHERE user_id=$1',[ids[2]])).rows[0].count),1)
  assert.equal(Number((await db.query('SELECT count(*) FROM collection.friendships')).rows[0].count),0)
  assert.equal(Number((await db.query('SELECT count(*) FROM collection.profiles')).rows[0].count),2)

  const log=(await db.query("SELECT actor_id,details FROM collection.access_activity WHERE action='account_deleted'")).rows
  assert.equal(log.length,1);assert.equal(log[0].actor_id,ids[0]);assert.equal(log[0].details.related_username,'remove1')
  assert.equal((await db.query("SELECT count(*) FROM collection.access_activity WHERE action='item_deleted'")).rows[0].count,0,'cascade is not logged as item deletions')
  assert.equal((await fetch(base+'lookup?username=remove1',{headers:{Cookie:`__Host-koleksiyonum_session=${tokens[0]}`}})).status,404)
  assert.equal((await call('delete',target)).status,404,'deleting again finds nothing')

  // The same e-mail and username are free for a brand new account.
  const again=(await db.query("INSERT INTO accounts.users(email,email_verified_at,password_hash) VALUES('Remove1@example.test',now(),'x') RETURNING id")).rows[0].id
  await db.query("INSERT INTO collection.profiles(id,username,display_name) VALUES($1,'remove1','Yeni')",[again])
  assert.notEqual(again,ids[1])
 }finally{if(app)await new Promise(r=>app.close(r));await db.close()}
})
