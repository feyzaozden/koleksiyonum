import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

test('operation history is transactional, actor-authenticated, admin-only and avoids duplicate/cascade events',async()=>{
 const db=new PGlite()
 try{
  await db.exec('CREATE ROLE collection_app')
  const dir=new URL('../backend/migrations/',import.meta.url)
  for(const f of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(f,dir),'utf8'))
  const ids=[],sessions=['a'.repeat(64),'b'.repeat(64),'c'.repeat(64)]
  for(let i=0;i<3;i++){
   const id=(await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id',[`audit${i}@example.test`])).rows[0].id;ids.push(id)
   await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)',[id,'audit'+i])
   await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)',[sessions[i],id])
  }
  await db.query('INSERT INTO collection.admins(user_id) VALUES($1)',[ids[0]])
  await db.exec('SET ROLE collection_app')
  const invoke=async(fn,args)=> (await db.query(`SELECT collection.${fn}(${args.map((_,i)=>'$'+(i+1)).join(',')}) AS result`,args)).rows[0].result
  const history=async(user='',action='')=>(await invoke('access_history',[sessions[0],user,action,null])).entries
  const social=(op,target,user)=>invoke('social',[sessions[user],op,{user_id:ids[target]}])
  const discuss=(op,data,user=1)=>invoke('discussion',[sessions[user],op,data])
  const write=(id,revision,data)=>invoke('write_own_item',[sessions[0],id,revision,data])
  let item=await write(null,null,{category:'kitap',title:'Audit book'})
  assert.equal((await history())[0].action,'item_added')
  await assert.rejects(invoke('delete_own_item',[sessions[1],item.id,item.revision]))
  await assert.rejects(write(item.id,999,{title:'Conflict'}))
  assert.equal((await history()).length,1)
  item=await write(item.id,item.revision,{note:'Private note'})
  const before=(await history()).length
  item=await write(item.id,item.revision,{note:'Private note'})
  assert.equal((await history()).length,before)
  await social('request',0,1);await social('request',0,1)
  assert.equal((await history('audit1','friend_requested')).length,1)
  await social('accept',1,0)
  assert.equal((await history('audit0','friend_accepted')).length,1)
  await discuss('item_vote',{item_id:item.id,reaction:1});await discuss('item_vote',{item_id:item.id,reaction:1})
  assert.equal((await history('audit1','item_reaction')).length,1)
  await discuss('item_vote',{item_id:item.id,reaction:-1})
  await discuss('item_vote',{item_id:item.id,reaction:null})
  assert.equal((await history('audit1','item_reaction')).length,3)
  const comment=(await discuss('add',{item_id:item.id,body:'Secret anonymous body',anonymous:true})).entry
  const reply=(await discuss('add',{item_id:item.id,body:'Reply',parent_id:comment.id},0)).entry
  assert.equal((await history('audit0','reply_added')).length,1)
  const visible=await discuss('list',{item_id:item.id},0)
  assert.equal(visible.entries[0].username,null)
  await discuss('comment_vote',{comment_id:comment.id,reaction:1},0)
  await discuss('delete',{comment_id:comment.id},0);await discuss('delete',{comment_id:comment.id},0)
  assert.equal((await history('audit0','comment_deleted')).length,1)
  assert.equal((await history('audit0','comment_reaction')).length,1)
  assert.equal((await history('audit1','comment_added')).length,1)
  await assert.rejects(invoke('access_history',[sessions[1],'','',null]),/yetkin yok/)
  await assert.rejects(db.query('SELECT * FROM collection.access_activity'),/permission denied/)
  await assert.rejects(db.query('UPDATE collection.items SET title=$1 WHERE id=$2',['fake',item.id]),/permission denied/)
  await assert.rejects(invoke('access_visit',[sessions[1],'00000000-0000-0000-0000-000000000001','item_deleted']))
  const count=(await history()).length
  await db.exec('BEGIN')
  await write(null,null,{category:'film',title:'Rolled back'})
  await db.exec('ROLLBACK')
  assert.equal((await history()).length,count)
  await social('remove',0,1);await social('remove',0,1)
  assert.equal((await history('audit1','friend_removed')).length,1)
  await invoke('delete_own_item',[sessions[0],item.id,item.revision])
  assert.equal((await history('audit0','item_deleted')).length,1)
  assert.equal((await history('audit0','comment_deleted')).length,1) // Cascaded reply deletion is not a separate user action.
  assert.ok(reply.id)
  const all=JSON.stringify(await history())
  for(const secret of ['Secret anonymous body','Private note','token_hash','password_hash'])assert.ok(!all.includes(secret))
  // Context never survives the transaction. Maintenance inserts aren't fabricated user activity.
  await db.exec('RESET ROLE')
  await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'kitap','Imported')",[ids[0]])
  await db.exec('SET ROLE collection_app')
  assert.equal((await history('audit0','item_added')).length,1)
 }finally{await db.close()}
})
