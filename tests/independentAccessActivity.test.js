import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createHash,randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { hashPassword } from '../backend/src/password.js'
test('access history records successful sessions atomically, deduplicates client visits, enforces admin reads and retention',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const f of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(f,dir),'utf8'))
  const password='ExamplePassword9',passwordHash=await hashPassword(password),tokens=['a','b'].map(v=>v.repeat(64)),ids=[]
  const digest=v=>createHash('sha256').update(v).digest('hex')
  for(let i=0;i<2;i++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at,password_hash) VALUES($1,now(),$2) RETURNING id',[`activity${i}@example.test`,passwordHash])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,'activity'+i])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[digest(tokens[i]),id])
  }
  await db.query('INSERT INTO collection.admins(user_id) VALUES($1)',[ids[0]])
  await db.exec('SET ROLE collection_app')
  await assert.rejects(db.query('SELECT * FROM collection.access_activity'))
  await assert.rejects(db.query('SELECT accounts.issue_session_without_activity($1,$2,$3,NULL,false)',[ids[1],passwordHash,digest('c'.repeat(64))]))
  app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
  await new Promise(r=>app.listen(0,'127.0.0.1',r))
  const base=`http://127.0.0.1:${app.address().port}`,cookie=i=>`__Host-koleksiyonum_session=${tokens[i]}`
  const post=(path,data,i=1,origin='https://test.example')=>fetch(base+path,{method:'POST',headers:{Cookie:cookie(i),Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)})
  const list=async(filters={},i=0)=>{const r=await fetch(base+'/api/collection/activity/list?'+new URLSearchParams(filters),{headers:{Cookie:cookie(i)}});return {status:r.status,...await r.json()}}
  assert.equal((await list()).entries.length,0)
  assert.equal((await post('/auth/login',{email:'activity1@example.test',password:'WrongPassword9'})).status,401)
  assert.equal((await list()).entries.length,0)
  const logged=await post('/auth/login',{email:'activity1@example.test',password});assert.equal(logged.status,200)
  tokens[1]=logged.headers.get('set-cookie').split(';')[0].split('=')[1]
  let entries=(await list()).entries;assert.equal(entries.length,1);assert.equal(entries[0].action,'auth_login');assert.equal(entries[0].origin,'server')
  assert.equal(entries[0].document_id,undefined);assert.equal(entries[0].token_hash,undefined)
  await fetch(base+'/auth/session',{headers:{Cookie:cookie(1)}});await fetch(base+'/auth/session',{headers:{Cookie:cookie(1)}})
  assert.equal((await list()).entries.length,1)
  const changed=await post('/auth/change-password',{current_password:password,password:'NewPassword99',password_confirmation:'NewPassword99'})
  assert.equal(changed.status,200);tokens[1]=changed.headers.get('set-cookie').split(';')[0].split('=')[1]
  assert.equal((await list()).entries.length,1)
  const visit={document_id:randomUUID(),navigation_kind:'navigate'}
  assert.equal((await post('/api/collection/activity/visit',visit,1,'https://evil.test')).status,403)
  assert.equal((await post('/api/collection/activity/visit',{...visit,actor_id:ids[0]})).status,400)
  assert.equal((await post('/api/collection/activity/visit',{...visit,navigation_kind:'auth_login'})).status,400)
  assert.equal((await post('/api/collection/activity/visit',visit)).status,200)
  assert.equal((await post('/api/collection/activity/visit',visit)).status,200)
  assert.equal((await post('/api/collection/activity/visit',{document_id:randomUUID(),navigation_kind:'reload'})).status,200)
  entries=(await list({username:'ACTIVITY1'})).entries;assert.equal(entries.length,3)
  assert.equal(entries.filter(e=>e.origin==='client_reported').length,2)
  assert.equal((await list({username:'activity0'})).entries.length,0)
  assert.equal((await list({username:'missing'})).user_found,false)
  assert.equal((await list({},1)).status,403)
  assert.equal((await fetch(base+'/api/collection/activity/list')).status,401)
  assert.equal((await list({action:'page_reloaded'})).entries.length,1)
  await db.exec('RESET ROLE')
  await db.query("INSERT INTO collection.access_activity(actor_id,action,origin,occurred_at) VALUES($1,'auth_login','server',now()-interval '91 days')",[ids[1]])
  await db.exec('SET ROLE collection_app');assert.equal((await list()).entries.length,3)
  await post('/api/collection/activity/visit',{document_id:randomUUID(),navigation_kind:'back_forward'})
  await db.exec('RESET ROLE');assert.equal((await db.query("SELECT count(*)::int AS n FROM collection.access_activity WHERE occurred_at<now()-interval '90 days'")).rows[0].n,0)
  await db.query("UPDATE accounts.auth_limits SET attempts=100 WHERE bucket=$1",['access-visit:'+ids[1]])
  await db.exec('SET ROLE collection_app')
  assert.equal((await post('/api/collection/activity/visit',{document_id:randomUUID(),navigation_kind:'navigate'})).status,429)
  assert.equal((await post('/api/collection/activity/visit',visit)).status,200)
  await db.exec('RESET ROLE')
  await db.query("INSERT INTO collection.access_activity(actor_id,action,origin,document_id,navigation_kind) SELECT $1,'site_opened','client_reported',gen_random_uuid(),'navigate' FROM generate_series(1,55)",[ids[1]])
  await db.exec('SET ROLE collection_app')
  const first=(await list()).entries,second=(await list({before_id:first.at(-1).id})).entries
  assert.equal(first.length,50);assert.equal(first.length+second.length,59);assert.equal(new Set([...first,...second].map(e=>e.id)).size,59)
  await db.exec('RESET ROLE');await db.query('DELETE FROM collection.admins WHERE user_id=$1',[ids[0]]);await db.exec('SET ROLE collection_app')
  assert.equal((await list()).status,403)
 }finally{if(app){app.closeAllConnections();await new Promise(r=>app.close(r))}await db.close()}
})
