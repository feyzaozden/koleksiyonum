import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('account controls enforce admin/CSRF/revisions, all creation paths, session revocation and reversible restrictions',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const f of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(f,dir),'utf8'))
  const ids=[],tokens=['a','b','c'].map(c=>c.repeat(64)),hashes=tokens.map(t=>createHash('sha256').update(t).digest('hex'))
  for(let i=0;i<3;i++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at,password_hash) VALUES($1,now(),$2) RETURNING id',[`control${i}@example.test`,'test-hash'])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,'control'+i])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[hashes[i],id])
  }
  await db.query('INSERT INTO collection.admins(user_id) VALUES($1)',[ids[0]])
  await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted')",[ids[0],ids[1]])
  await db.exec('SET ROLE collection_app')
  const invoke=async(fn,args)=>(await db.query(`SELECT collection.${fn}(${args.map((_,i)=>'$'+(i+1)).join(',')}) AS result`,args)).rows[0].result
  const write=(user,id,revision,data)=>invoke('write_own_item',[hashes[user],id,revision,data])
  const discussion=(op,data,user=1)=>invoke('discussion',[hashes[user],op,data])
  const owned=await write(1,null,null,{category:'kitap',title:'Existing'})
  const other=await write(0,null,null,{category:'film',title:'Other'})
  const comment=(await discussion('add',{item_id:other.id,body:'Old comment'})).entry
  await discussion('item_vote',{item_id:other.id,reaction:1})
  await discussion('comment_vote',{comment_id:comment.id,reaction:1},0)
  app=createApp({query:(...a)=>db.query(...a)},{origin:'https://test.example'})
  await new Promise(r=>app.listen(0,'127.0.0.1',r))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/accounts/`
  const call=async(op,data,user=0,origin='https://test.example')=>{
   const read=op==='lookup',r=await fetch(base+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:r.status,...await r.json()}
  }
  const payload=(a,flags={})=>({user_id:a.user_id,revision:a.revision,block_items:a.block_items,block_comments:a.block_comments,block_reactions:a.block_reactions,disabled:a.disabled,...flags})
  assert.equal((await fetch(base+'lookup?username=control1')).status,401)
  assert.equal((await call('lookup',{username:'control1'},1)).status,403)
  assert.equal((await call('lookup',{username:'missing'})).status,404)
  let target=await call('lookup',{username:'CONTROL1'});assert.equal(target.status,200)
  assert.equal(target.email,undefined);assert.equal(target.password_hash,undefined)
  const self=await call('lookup',{username:'control0'});assert.equal(self.editable,false)
  assert.equal((await call('save',payload(self,{disabled:true}))).status,403)
  assert.equal((await call('save',payload(target,{block_items:true}),0,'https://evil.test')).status,403)
  assert.equal((await call('save',{...payload(target),block_items:'false'})).status,400)
  assert.equal((await call('save',{...payload(target),actor_id:ids[2]})).status,400)
  assert.equal((await call('save',payload(target),1)).status,403)
  const initial=target
  target=await call('save',payload(target,{block_items:true}));assert.equal(target.status,200)
  assert.equal((await call('save',payload(initial))).status,409)
  await assert.rejects(write(1,null,null,{category:'kitap',title:'Blocked'}),/kısıtlandı/)
  const denied=await fetch(base.replace('/accounts/',''),{method:'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[1]}`,Origin:'https://test.example','Content-Type':'application/json'},body:JSON.stringify({category:'kitap',title:'HTTP blocked'})})
  assert.equal(denied.status,403);assert.match((await denied.json()).error,/kısıtlandı/)
  // Same database trigger protects catalog and music inserts, not only the manual endpoint.
  await db.exec('RESET ROLE')
  await db.query('SELECT collection.require_actor($1)',[hashes[1]])
  await db.exec('BEGIN')
  await db.query('SELECT collection.require_actor($1)',[hashes[1]])
  await assert.rejects(db.query("INSERT INTO collection.items(user_id,category,title,source,source_id) VALUES($1,'film','Catalog','tmdb',123)",[ids[1]]),/kısıtlandı/)
  await db.exec('ROLLBACK')
  await db.exec('BEGIN');await db.query('SELECT collection.require_actor($1)',[hashes[1]])
  await assert.rejects(db.query("INSERT INTO collection.items(user_id,category,title,youtube_id) VALUES($1,'muzik','Music','abcdefghijk')",[ids[1]]),/kısıtlandı/)
  await db.exec('ROLLBACK');await db.exec('SET ROLE collection_app')
  const edited=await write(1,owned.id,owned.revision,{note:'Still editable'})
  await discussion('add',{item_id:other.id,body:'Comments still allowed'})
  target=await call('save',payload(target,{block_comments:true,block_reactions:true}));assert.equal(target.status,200)
  await assert.rejects(discussion('add',{item_id:other.id,body:'Blocked'}),/kısıtlandı/)
  await assert.rejects(discussion('add',{item_id:other.id,body:'Blocked reply',parent_id:comment.id}),/kısıtlandı/)
  await assert.rejects(discussion('item_vote',{item_id:other.id,reaction:-1}),/kısıtlandı/)
  const ownAdminComment=(await discussion('add',{item_id:other.id,body:'Admin comment'},0)).entry
  await assert.rejects(discussion('comment_vote',{comment_id:ownAdminComment.id,reaction:1}),/kısıtlandı/)
  await discussion('item_vote',{item_id:other.id,reaction:null})
  await discussion('delete',{comment_id:comment.id})
  await invoke('delete_own_item',[hashes[1],edited.id,edited.revision])
  const hist=async()=>(await invoke('access_history',[hashes[0],'control0','account_controls_changed',null])).entries
  assert.equal((await hist()).length,2)
  const noChange=await call('save',payload(target));assert.equal(noChange.revision,target.revision);assert.equal((await hist()).length,2)
  await db.exec('RESET ROLE')
  await db.query("INSERT INTO accounts.action_tokens(token_hash,user_id,purpose,expires_at) VALUES($1,$2,'reset',now()+interval '1 hour')",['d'.repeat(64),ids[1]])
  await db.exec('SET ROLE collection_app')
  target=await call('save',payload(target,{disabled:true}));assert.equal(target.status,200)
  await assert.rejects(invoke('list_own_items',[hashes[1],null,50,0]),/Giriş yap/)
  assert.equal((await db.query('SELECT accounts.issue_session($1,$2,$3,NULL,false) AS ok',[ids[1],'test-hash','e'.repeat(64)])).rows[0].ok,false)
  await db.exec('RESET ROLE')
  assert.equal((await db.query('SELECT count(*)::int AS n FROM accounts.sessions WHERE user_id=$1',[ids[1]])).rows[0].n,0)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM accounts.action_tokens WHERE user_id=$1',[ids[1]])).rows[0].n,0)
  await db.exec('SET ROLE collection_app')
  target=await call('save',payload(target,{disabled:false,block_items:false,block_comments:false,block_reactions:false}));assert.equal(target.status,200)
  await assert.rejects(invoke('list_own_items',[hashes[1],null,50,0]),/Giriş yap/) // Old sessions remain invalid.
  assert.equal((await db.query('SELECT accounts.issue_session($1,$2,$3,NULL,false) AS ok',[ids[1],'test-hash',hashes[1]])).rows[0].ok,true)
  await write(1,null,null,{category:'kitap',title:'Allowed again'})
  assert.equal((await hist()).length,4)
  assert.equal((await hist())[0].details.related_username,'control1')
  await assert.rejects(db.query('UPDATE accounts.users SET block_items=false WHERE id=$1',[ids[1]]),/permission denied/)
  await db.exec('RESET ROLE');await db.query('DELETE FROM collection.admins WHERE user_id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('save',payload(target))).status,403)
 }finally{if(app){app.closeAllConnections();await new Promise(r=>app.close(r))}await db.close()}
})
