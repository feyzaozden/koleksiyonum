import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { hashPassword,verifyPassword,canUpgradePassword,isLegacyPassword } from '../backend/src/password.js'
const bcrypt=createRequire(new URL('../backend/package.json',import.meta.url))('bcryptjs')
test('legacy bcrypt authenticates and upgrades atomically without allowing stale or disabled logins',async()=>{
 const db=new PGlite();let app
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const f of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(f,dir),'utf8'))
  const password='ExistingPassword9',legacy=await bcrypt.hash(password,6)
  for(const variant of ['2a','2b','2y'])assert.equal(await verifyPassword(password,legacy.replace('$2b$',`$${variant}$`)),true)
  assert.equal(isLegacyPassword(legacy.replace('$06$','$31$')),false)
  assert.equal(await verifyPassword('wrong',legacy),false)
  assert.equal(canUpgradePassword('ü'.repeat(36),legacy),true)
  assert.equal(canUpgradePassword('ü'.repeat(37),legacy),false)
  const long='A'.repeat(72)+'suffix9',longHash=await bcrypt.hash(long,6)
  assert.equal(await verifyPassword(long,longHash),true)
  const user=(await db.query('INSERT INTO accounts.users(email,password_hash,email_verified_at) VALUES($1,$2,now()) RETURNING id',['legacy@example.test',legacy])).rows[0].id
  await db.query("INSERT INTO collection.profiles(id,username,display_name) VALUES($1,'legacy','Test')",[user])
  await db.exec('SET ROLE collection_app')
  app=createApp({query:(...a)=>db.query(...a)},{origin:'https://test.example'})
  await new Promise(r=>app.listen(0,'127.0.0.1',r))
  const base=`http://127.0.0.1:${app.address().port}`
  const login=p=>fetch(base+'/auth/login',{method:'POST',headers:{Origin:'https://test.example','Content-Type':'application/json'},body:JSON.stringify({email:'legacy@example.test',password:p})})
  const state=async()=>{await db.exec('RESET ROLE');const r=(await db.query('SELECT password_hash,(SELECT count(*)::int FROM accounts.sessions) AS sessions,(SELECT count(*)::int FROM collection.access_activity) AS logs FROM accounts.users WHERE id=$1',[user])).rows[0];await db.exec('SET ROLE collection_app');return r}
  assert.equal((await login('WrongPassword9')).status,401)
  assert.deepEqual(await state(),{password_hash:legacy,sessions:0,logs:0})
  const result=await login(password);assert.equal(result.status,200);assert.ok(result.headers.get('set-cookie'))
  const after=await state();assert.match(after.password_hash,/^scrypt\$/);assert.equal(after.sessions,1);assert.equal(after.logs,1)
  assert.equal(await verifyPassword(password,after.password_hash),true)
  assert.equal((await login(password)).status,200) // Subsequent login uses scrypt.
  const next=await hashPassword('Replacement9')
  assert.equal((await db.query('SELECT accounts.issue_session_with_upgrade($1,$2,$3,NULL,false,$4) AS ok',[user,legacy,'a'.repeat(64),next])).rows[0].ok,false)
  assert.equal((await state()).password_hash,after.password_hash)
  await db.exec('RESET ROLE');await db.query('UPDATE accounts.users SET password_hash=$2,disabled_at=now() WHERE id=$1',[user,legacy]);await db.exec('SET ROLE collection_app')
  assert.equal((await login(password)).status,401);assert.equal((await state()).password_hash,legacy)
  await db.exec('RESET ROLE');await db.query('UPDATE accounts.users SET disabled_at=NULL,password_hash=$2 WHERE id=$1',[user,longHash]);await db.exec('SET ROLE collection_app')
  assert.equal((await login(long)).status,200);assert.equal((await state()).password_hash,longHash)
  await assert.rejects(db.query('SELECT accounts.issue_session_with_upgrade($1,$2,$3,NULL,false,$4)',[user,longHash,'b'.repeat(64),'invalid']))
 }finally{if(app){app.closeAllConnections();await new Promise(r=>app.close(r))}await db.close()}
})
