// Dedicated local Docker database only. No production connection string accepted.
import {readFile,writeFile,mkdir,realpath} from 'node:fs/promises'
import path from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {parseCopy,rehearse} from './migration-rehearsal.mjs'
import {normalizePhoto} from '../backend/src/profile-photo.js'
import {isLegacyPassword} from '../backend/src/password.js'
const require=createRequire(new URL('../backend/package.json',import.meta.url)),{Client}=require('pg')
const [backup,storage]=process.argv.slice(2)
if(!backup||!storage)throw Error('Database and storage backup directories required')
const stamp=new Date().toISOString().replace(/[:.]/g,'-'),name='koleksiyonum-rehearsal-'+stamp.toLowerCase(),password=randomBytes(32).toString('hex')
const out=path.resolve('backups','full-'+stamp);await mkdir(out,{recursive:true})
const data=await readFile(path.join(backup,'data.sql')),checksum=createHash('sha256').update(data).digest('hex')
const sums=await readFile(path.join(backup,'checksums.csv'),'utf8')
if(!sums.split(/\r?\n/).some(s=>s.toLowerCase()===`"${checksum}","data.sql"`))throw Error('Checksum mismatch')
const tables=parseCopy(data.toString('utf8')),manifest=JSON.parse(await readFile(path.join(storage,'manifest.json'),'utf8'))
if(!manifest.complete)throw Error('Incomplete storage backup')
const files=new Map(),filesRoot=await realpath(path.join(storage,'files'))
for(const f of manifest.files){
 const p=await realpath(path.resolve(filesRoot,f.bucket,f.name))
 if(!p.startsWith(filesRoot+path.sep))throw Error('Unsafe file path')
 const bytes=await readFile(p)
 if(bytes.length!==f.size||createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('Storage checksum mismatch')
 files.set(f.bucket+'/'+f.name,bytes)
}
for(const u of tables.get('auth.users').rows)if(u.encrypted_password&&!isLegacyPassword(u.encrypted_password))throw Error('Unsupported password format')
function docker(args,env={}){const r=spawnSync('docker',args,{encoding:'utf8',env:{...process.env,...env}});if(r.status!==0)throw Error('Docker operation failed');return r.stdout.trim()}
docker(['run','-d','--name',name,'--label','koleksiyonum-purpose=migration-rehearsal','-e','POSTGRES_PASSWORD','-e','POSTGRES_DB=collection_rehearsal','-p','127.0.0.1::5432','postgres:17-bookworm'],{POSTGRES_PASSWORD:password})
const port=Number(docker(['port',name,'5432/tcp']).split(':').at(-1))
const config={host:'127.0.0.1',port,user:'postgres',password,database:'collection_rehearsal'}
let db,report
try{
 for(let n=0;n<30;n++){try{db=new Client(config);await db.connect();break}catch{await db?.end().catch(()=>{});db=null;await new Promise(r=>setTimeout(r,1000))}}
 if(!db)throw Error('Database startup timeout')
 // All source rows are retained privately for accounting, including tombstones and old history.
 report=await rehearse(tables,{db:{query:(...a)=>db.query(...a),exec:s=>db.query(s)},passwords:true,finish:async(db,r)=>{
  await db.exec('CREATE SCHEMA migration_archive; REVOKE ALL ON SCHEMA migration_archive FROM PUBLIC,collection_app; CREATE TABLE migration_archive.rows(source text,ordinal integer,data jsonb,PRIMARY KEY(source,ordinal)); CREATE TABLE migration_archive.files(name text PRIMARY KEY,data bytea); REVOKE ALL ON ALL TABLES IN SCHEMA migration_archive FROM PUBLIC,collection_app')
  for(const [source,t] of tables){if(source.startsWith('auth.')&&source!=='auth.users')continue
   for(let i=0;i<t.rows.length;i++)await db.query('INSERT INTO migration_archive.rows VALUES($1,$2,$3)',[source,i+1,t.rows[i]])}
  for(const [key,bytes] of files)await db.query('INSERT INTO migration_archive.files VALUES($1,$2)',[key,bytes])
  async function image(bucket,key){if(!key)return null;const bytes=files.get(bucket+'/'+key);if(!bytes)throw Error('Referenced storage file missing');return normalizePhoto(bytes)}
  let photos=0,covers=0
  for(const p of tables.get('public.profiles').rows)if(p.avatar_path){await db.query('INSERT INTO collection.profile_photos VALUES($1,$2)',[p.id,await image('profile-photos',p.avatar_path)]);photos++}
  for(const p of tables.get('public.music_playlists')?.rows||[])if(p.cover_path){await db.query('UPDATE collection.playlists SET image=$2 WHERE id=$1',[p.id,await image('music-covers',p.cover_path)]);covers++}
  const memberships=[...(tables.get('public.music_playlist_items')?.rows||[])].sort((a,b)=>a.added_at.localeCompare(b.added_at)||Number(BigInt(a.item_id)-BigInt(b.item_id)))
  for(const row of memberships){
   const valid=await db.query("SELECT 1 FROM collection.playlists p JOIN collection.items i ON i.id=$2 WHERE p.id=$1 AND p.owner_id=i.user_id AND i.category='muzik'",[row.playlist_id,row.item_id]);if(!valid.rows.length)throw Error('Invalid playlist membership')
   await db.query('INSERT INTO collection.playlist_items(playlist_id,item_id) VALUES($1,$2)',[row.playlist_id,row.item_id])
  }
  for(const p of tables.get('collection_private.site_privacy')?.rows||[])await db.query('UPDATE collection.site_privacy SET title=$1,body=$2,revision=$3,updated_at=$4',[p.title,p.body,p.version,p.updated_at])
  let notifications=0,archivedNotifications=0
  for(const n of tables.get('collection_private.reaction_notifications')?.rows||[]){
   const item=n.item_id||n.comment_item_id
   const valid=await db.query('SELECT EXISTS(SELECT 1 FROM collection.items WHERE id=$1) AS item,EXISTS(SELECT 1 FROM collection.comments WHERE id=$2) AS comment,EXISTS(SELECT 1 FROM accounts.users WHERE id=$3) AS actor',[item,n.comment_id,n.actor_id])
   if(!valid.rows[0].item||!valid.rows[0].actor||(n.comment_id&&!valid.rows[0].comment)||!['reaction','comment','reply','comment_reaction'].includes(n.kind)){archivedNotifications++;continue}
   await db.query('INSERT INTO collection.notifications(id,owner_id,actor_id,kind,item_id,comment_id,reaction,event_key,created_at,read_at) OVERRIDING SYSTEM VALUE VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[n.id,n.owner_id,n.actor_id,n.kind,item,n.comment_id,n.reaction,'legacy:'+n.id,n.created_at,n.read_at]);notifications++
  }
  for(const b of tables.get('collection_private.item_creation_blocks')?.rows||[])await db.query('UPDATE accounts.users SET block_items=true WHERE id=$1',[b.user_id])
  const seqs=await db.query("SELECT table_schema,table_name,column_name FROM information_schema.columns WHERE table_schema='collection' AND is_identity='YES'")
  for(const s of seqs.rows)await db.query(`SELECT setval(pg_get_serial_sequence($1,$2),greatest(coalesce(max("${s.column_name}"),0),1),coalesce(max("${s.column_name}"),0)>0) FROM collection."${s.table_name}"`,['collection.'+s.table_name,s.column_name])
  await db.exec('ALTER ROLE collection_app LOGIN')
  const runtimePassword=randomBytes(32).toString('hex')
  await db.exec(`ALTER ROLE collection_app PASSWORD '${runtimePassword}'`)
  await writeFile(path.join(out,'runtime.local.json'),JSON.stringify({...config,user:'collection_app',password:runtimePassword}),{flag:'wx'})
  r.fullImport={photos,playlistCovers:covers,playlistMemberships:memberships.length,notifications,archivedNotifications,archiveRows:[...tables].filter(([k])=>!k.startsWith('auth.')||k==='auth.users').reduce((n,[,t])=>n+t.rows.length,0),storageFiles:files.size,legacyHistory:'preserved_in_private_archive'}
  // Re-enable the production notification triggers after loading historical rows.
  const ts=await db.query("SELECT c.relname,t.tgname FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='collection' AND p.proname='notify_event'")
  for(const t of ts.rows)await db.exec(`ALTER TABLE collection."${t.relname}" ENABLE TRIGGER "${t.tgname}"`)
 }})
 if(report.tables.some(t=>t.rejected))throw Error('Rejected source rows; rehearsal not ready')
 await db.query('RESET ROLE')
 await writeFile(path.join(out,'report.json'),JSON.stringify({...report,mode:'local_postgresql_17',container:name,sourceSha256:checksum,readyForCutover:false},null,2))
 console.log(JSON.stringify({directory:out,container:name,fullImport:report.fullImport,acceptedItems:report.tables.find(t=>t.source==='public.items').accepted}))
}catch{console.error('Full rehearsal incomplete. Container retained for diagnosis; no remote changes.');process.exitCode=1}
finally{await db?.end()}
