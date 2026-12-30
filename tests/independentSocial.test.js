import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('privacy, friendship direction, revocation and visitor access are enforced by database', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/',import.meta.url)
    for (const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file,dir),'utf8'))
    const tokens=['a','b','c'].map(c=>c.repeat(64)), ids=[]
    for (let i=0;i<3;i++) {
      const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`social${i}@example.test`])).rows[0].id
      ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name,bio) VALUES($1,$2,$2,$3)',[id,`social${i}`,'Private bio'])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[createHash('sha256').update(tokens[i]).digest('hex'),id])
      await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'kitap','Private book')",[id])
      await db.query('INSERT INTO collection.profile_photos(user_id,image) VALUES($1,$2)',[id,Buffer.from('test-image')])
    }
    await db.exec('SET ROLE collection_app')
    app=createApp({query:(...args)=>db.query(...args)},{origin:'https://test.example'})
    await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
    const base=`http://127.0.0.1:${app.address().port}/api/collection/social/`
    const call=(op,data={},user=0,origin='https://test.example')=>{
      const read=['search','connections','profile','items','photo'].includes(op)
      return fetch(base+op+(read?'?'+new URLSearchParams(data):''),{method:read?'GET':'POST',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[user]}`,Origin:origin,'Content-Type':'application/json'},body:read?undefined:JSON.stringify(data)})
    }
    const relation=async(user,target)=> (await (await call('connections',{},user)).json()).people.find(p=>p.id===ids[target])?.relationship
    assert.equal((await fetch(base+'search?q=social')).status,401)
    assert.equal((await call('privacy',{is_public:true,revision:1},0,'https://evil.test')).status,403)
    assert.equal((await call('privacy',{is_public:'false',revision:1})).status,400)
    assert.equal((await call('privacy',{is_public:true,revision:1,user_id:ids[1]})).status,400)
    assert.equal((await call('request',{user_id:ids[0]})).status,400)
    const people=(await (await call('search',{q:'SOCIAL'})).json()).people
    assert.equal(people.length,2); assert.ok(!('email' in people[0])); assert.ok(!('bio' in people[0]))
    const hidden=await (await call('profile',{user_id:ids[1]})).json()
    assert.equal(hidden.joined_at,null); assert.equal(hidden.friends_since,null)
    assert.equal(hidden.can_view,false); assert.equal(hidden.bio,null); assert.equal(hidden.has_photo,false)
    assert.equal((await call('items',{user_id:ids[1]})).status,403)
    assert.equal((await call('photo',{user_id:ids[1]})).status,403)
    assert.equal((await call('request',{user_id:ids[1]})).status,200)
    assert.equal((await call('request',{user_id:ids[1]})).status,200)
    assert.equal(await relation(0,1),'outgoing'); assert.equal(await relation(1,0),'incoming')
    assert.equal((await call('accept',{user_id:ids[1]})).status,409)
    assert.equal((await call('accept',{user_id:ids[0]},2)).status,409)
    assert.equal((await call('accept',{user_id:ids[0]},1)).status,200)
    assert.equal(await relation(0,1),'accepted'); assert.equal(await relation(1,0),'accepted')
    // Kabul tarihi kayıtlı olmayan eski arkadaşlıkta da tarih dolu gelir.
    for(const old of [false,true]){
      if(old){await db.exec('RESET ROLE');await db.query('UPDATE collection.friendships SET accepted_at=NULL');await db.exec('SET ROLE collection_app')}
      const friend=await (await call('profile',{user_id:ids[1]})).json();assert.ok(friend.friends_since);assert.ok(friend.joined_at)
    }
    assert.equal((await (await call('items',{user_id:ids[1]})).json()).items[0].title,'Private book')
    assert.equal((await call('photo',{user_id:ids[1]})).status,200)
    assert.equal((await call('items',{user_id:ids[1]},2)).status,403)
    await call('remove',{user_id:ids[1]},2) // third party cannot remove others' relationship
    assert.equal(await relation(0,1),'accepted')
    await call('remove',{user_id:ids[1]})
    assert.equal((await call('items',{user_id:ids[1]})).status,403)
    assert.equal((await call('photo',{user_id:ids[1]})).status,403)
    const publicProfile=await (await call('privacy',{revision:1,is_public:true},1)).json()
    assert.equal(publicProfile.is_public,true); assert.equal(publicProfile.revision,2)
    assert.equal((await call('privacy',{revision:1,is_public:false},1)).status,409)
    assert.equal((await call('items',{user_id:ids[1]},2)).status,200)
    await call('request',{user_id:ids[1]}) // private requester -> public recipient: immediate mutual friendship
    assert.equal(await relation(0,1),'accepted')
    assert.equal((await call('items',{user_id:ids[0]},1)).status,200)
    await call('request',{user_id:ids[2]},1) // public requester -> private recipient: pending
    assert.equal(await relation(1,2),'outgoing')
    await call('remove',{user_id:ids[1]},2) // reject
    assert.equal(await relation(1,2),undefined)
    await call('request',{user_id:ids[2]},1)
    await call('remove',{user_id:ids[2]},1) // cancel
    assert.equal(await relation(1,2),undefined)
    await call('request',{user_id:ids[2]})
    await call('request',{user_id:ids[0]},2) // crossed explicit requests imply mutual consent
    assert.equal(await relation(0,2),'accepted')
    await call('privacy',{revision:2,is_public:false},1)
    assert.equal((await call('items',{user_id:ids[1]},2)).status,403)
    assert.equal((await call('items',{user_id:ids[1]})).status,200)
    assert.equal((await call('items',{user_id:ids[1],limit:51})).status,400)
    assert.equal((await call('items',{user_id:ids[1],offset:-1})).status,400)
    const forbiddenEdit=await fetch(`http://127.0.0.1:${app.address().port}/api/collection/2`,{method:'PATCH',headers:{Cookie:`__Host-koleksiyonum_session=${tokens[0]}`,Origin:'https://test.example','Content-Type':'application/json'},body:JSON.stringify({revision:1,title:'Not mine'})})
    assert.equal(forbiddenEdit.status,404)
    for(const table of ['collection.profiles','collection.friendships','collection.items','collection.profile_photos']) await assert.rejects(db.query(`SELECT * FROM ${table}`),/permission denied/)
    await db.exec('RESET ROLE')
    await db.query('UPDATE accounts.auth_limits SET attempts=50 WHERE bucket=$1',['friend-request:'+ids[0]])
    await db.exec('SET ROLE collection_app')
    const limited=await call('request',{user_id:ids[1]})
    assert.equal(limited.status,429); assert.equal(limited.headers.get('retry-after'),'900')
    await db.exec('RESET ROLE')
    await db.query('UPDATE accounts.users SET disabled_at=now() WHERE id=$1',[ids[1]])
    await db.exec('SET ROLE collection_app')
    assert.equal((await call('profile',{user_id:ids[1]})).status,404)
    assert.equal((await call('connections',{},1)).status,401)
  } finally { if(app) await new Promise(resolve=>app.close(resolve)); await db.close() }
})
