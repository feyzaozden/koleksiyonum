import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
test('admin content requires UUID grant, preserves announcement reads, isolates readers, versions public privacy and rejects stale writes',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const f of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(f,dir),'utf8'))
  const tokens=['a','b','c'].map(v=>v.repeat(64)),ids=[]
  for(let n=0;n<3;n++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`content${n}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,n===1?'feyza':'content'+n])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[createHash('sha256').update(tokens[n]).digest('hex'),id])
  }
  await db.query('INSERT INTO collection.admins(user_id) VALUES($1)',[ids[0]])
  await db.exec('SET ROLE collection_app')
  await assert.rejects(db.query('SELECT * FROM collection.admins'))
  await assert.rejects(db.query('INSERT INTO collection.admins(user_id) VALUES($1)',[ids[1]]))
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
  await new Promise(r=>app.listen(0,'127.0.0.1',r))
  const base=`http://127.0.0.1:${app.address().port}/api/collection/content/`
  const call=async(op,data={},user=0,origin='https://test.example')=>{
   const read=['permission','privacy','count','list'].includes(op)
   const r=await fetch(base+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
   return {status:r.status,...await r.json()}
  }
  assert.equal((await fetch(base+'list')).status,401)
  let policy=await (await fetch(base+'privacy')).json();assert.equal(policy.policy.revision,0);assert.equal(policy.policy.body,'')
  assert.equal((await call('permission')).admin,true);assert.equal((await call('permission',{},1)).admin,false)
  const draft={title:'New feature',body:'Plain text <script>alert(1)</script>',icon:'🔔'}
  assert.equal((await call('create',draft,1)).status,403)
  assert.equal((await call('create',draft,0,'https://evil.test')).status,403)
  assert.equal((await call('create',{...draft,admin:true})).status,400)
  assert.equal((await call('create',{...draft,body:' '})).status,400)
  let a=(await call('create',draft)).entry;assert.ok(a.id)
  assert.equal((await call('count',{},1)).unread,1)
  assert.equal((await call('read',{id:a.id},1)).status,200)
  assert.equal((await call('count',{},1)).unread,0);assert.equal((await call('count',{},2)).unread,1)
  const readAt=(await call('list',{},1)).entries[0].read_at
  assert.equal((await call('read',{id:a.id,user_id:ids[2]},1)).status,400)
  assert.equal((await call('edit',{...draft,id:a.id,revision:a.revision},1)).status,403)
  const original=a
  a=(await call('edit',{...draft,title:'Updated feature',id:a.id,revision:a.revision})).entry
  assert.equal(a.published_at,original.published_at);assert.equal(a.revision,2)
  assert.equal((await call('count',{},1)).unread,0);assert.equal((await call('list',{},1)).entries[0].read_at,readAt)
  assert.equal((await call('delete',{id:a.id,revision:1})).status,409)
  assert.equal((await call('edit',{...draft,id:a.id,revision:1})).status,409)
  assert.equal((await call('delete',{id:a.id,revision:2},1)).status,403)
  const b=(await call('create',{...draft,title:'Second'})).entry
  assert.equal((await call('list',{before_id:b.id})).entries[0].id,a.id)
  assert.equal((await call('delete',{id:a.id,revision:a.revision})).status,200)
  assert.equal((await call('read',{id:a.id},1)).status,404)
  assert.equal((await call('privacy-save',{title:'Policy',body:'Text',revision:0},1)).status,403)
  policy=(await call('privacy-save',{title:'Policy',body:'Text',revision:0})).policy;assert.equal(policy.revision,1)
  assert.equal((await (await fetch(base+'privacy')).json()).policy.body,'Text')
  assert.equal((await call('privacy-save',{title:'Old',body:'Old',revision:0})).status,409)
  await call('privacy-save',{title:'Policy',body:'Updated text',revision:1})
  await db.exec('RESET ROLE')
  assert.equal((await db.query('SELECT count(*)::int AS n FROM collection.privacy_versions')).rows[0].n,2)
  policy=(await call('privacy-save',{title:'Policy',body:'Metin',title_en:'Privacy',body_en:'Text in English',revision:2})).policy;assert.deepEqual([policy.title_en,policy.body_en],['Privacy','Text in English'])
  policy=(await call('privacy-save',{title:'Policy',body:'Metin 2',revision:3})).policy;assert.equal(policy.body_en,'Text in English','a save without the English fields keeps them')
  assert.equal((await call('privacy-save',{title:'Policy',body:'x',body_en:'y'.repeat(50001),revision:4})).status,400)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM collection.announcement_reads WHERE announcement_id=$1',[a.id])).rows[0].n,0)
  await db.query('UPDATE collection.profiles SET username=$1 WHERE id=$2',['renamed',ids[0]])
  await db.exec('SET ROLE collection_app');assert.equal((await call('permission')).admin,true)
  await db.exec('RESET ROLE');await db.query('DELETE FROM collection.admins WHERE user_id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('create',draft)).status,403)
  await db.exec('RESET ROLE');await db.query('UPDATE accounts.users SET disabled_at=now() WHERE id=$1',[ids[1]]);await db.exec('SET ROLE collection_app')
  assert.equal((await call('count',{},1)).status,401)
 }finally{if(app){app.closeAllConnections();await new Promise(r=>app.close(r))}await db.close()}
})
