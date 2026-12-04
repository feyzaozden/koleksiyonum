// Offline only: never connects to a remote database or executes SQL from a backup.
import { readFile,readdir,mkdir,writeFile,stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { PGlite } from '@electric-sql/pglite'

export function decodeCopy(value){
 if(value==='\\N')return null
 return value.replace(/\\([0-7]{1,3}|x[0-9a-fA-F]{1,2}|[\s\S])/g,(_,s)=>{
  if(/^[0-7]/.test(s))return String.fromCharCode(parseInt(s,8))
  if(s.startsWith('x')&&s.length>1)return String.fromCharCode(parseInt(s.slice(1),16))
  return ({b:'\b',f:'\f',n:'\n',r:'\r',t:'\t',v:'\v','\\':'\\'})[s]??s
 })
}
export function parseCopy(text){
 const tables=new Map();let current=null
 for(const line of text.split(/\r?\n/)){
  if(current){
   if(line==='\\.'){current=null;continue}
   const values=line.split('\t').map(decodeCopy)
   if(values.length!==current.columns.length)throw new Error('backup_copy_width')
   current.rows.push(Object.fromEntries(current.columns.map((c,i)=>[c,values[i]])))
  }else if(/^COPY\s/i.test(line)){
   const m=line.match(/^COPY "([a-z_][a-z0-9_]*)"\."([a-z_][a-z0-9_]*)" \(("[a-z_][a-z0-9_]*"(?:, "[a-z_][a-z0-9_]*")*)\) FROM stdin;$/)
   if(!m)throw new Error('unsupported_copy_format')
   const key=m[1]+'.'+m[2];if(tables.has(key))throw new Error('duplicate_copy_table')
   current={columns:[...m[3].matchAll(/"([a-z_][a-z0-9_]*)"/g)].map(x=>x[1]),rows:[]};tables.set(key,current)
  }
 }
 if(current)throw new Error('truncated_copy')
 if(!tables.has('auth.users')||!tables.has('public.profiles')||!tables.has('public.items'))throw new Error('required_tables_missing')
 return tables
}
const columns=s=>Object.fromEntries(s.split(' ').map(c=>c.includes(':')?c.split(':'):[c,c]))
const bookGenres=new Set(['Bilim Kurgu','Edebiyat','Felsefe','Klasik','Roman','Tarih'])
export function mapLegacyItem(row){
 const status={okunacak:'bekliyor',okunuyor:'devam',okundu:'bitti','yarım kaldı':'devam'}
 return {...row,category:bookGenres.has(row.category)?'kitap':row.category,status:status[row.status]??row.status}
}
const plans=[
 ['public.profiles','collection.profiles',columns('id username display_name avatar_emoji created_at bio avatar_path is_public music_description music_cover_path')],
 ['public.items','collection.items',columns('id user_id category title creator year status note emoji start_date end_date rating added_at progress source source_id dedupe_key poster_path music_recording_id music_release_id album duration_ms youtube_id youtube_source_id featured_at')],
 ['public.friendships','collection.friendships',columns('id requester_id recipient_id status created_at accepted_at')],
 ['public.item_reactions','collection.item_reactions',columns('item_id voter_id reaction')],
 ['collection_private.item_comments','collection.comments',columns('id item_id author_id parent_id body anonymous created_at deleted_at')],
 ['collection_private.comment_reactions','collection.comment_reactions',columns('comment_id voter_id reaction')],
 ['collection_private.daily_item_usage','collection.daily_item_usage',columns('user_id day used')],
 ['collection_private.app_admins','collection.admins',columns('user_id')],
 ['collection_private.announcements','collection.announcements',columns('id title body icon published_at updated_at')],
 ['collection_private.announcement_reads','collection.announcement_reads',columns('user_id announcement_id read_at')],
 ['public.music_playlists','collection.playlists',columns('id owner_id:user_id name description created_at')],
]
export async function rehearse(tables,options={}){
 const db=options.db||new PGlite(),results=[],blockers=[],changes=[]
 const report={mode:'offline_memory_only',readyForCutover:false,sourceCounts:Object.fromEntries([...tables].map(([k,v])=>[k,v.rows.length])),tables:results,blockers,changes}
 const consumed=new Set(['auth.users'])
 const block=(code,count,extra={})=>{if(count)blockers.push({code,count,...extra})}
 try{
  await db.exec('CREATE ROLE collection_app; SET TIME ZONE \'UTC\'')
  const directory=new URL('../backend/migrations/',import.meta.url)
  const files=(await readdir(directory)).filter(f=>/^\d+_[a-z_][a-z0-9_]*\.sql$/.test(f)).sort()
  for(const f of files)await db.exec(await readFile(new URL(f,directory),'utf8'))
  report.targetMigrations=files
  // Notification triggers must not generate historical notifications from restored rows.
  const triggers=(await db.query("SELECT c.relname,t.tgname FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_proc p ON p.oid=t.tgfoid WHERE n.nspname='collection' AND p.proname='notify_event'")).rows
  for(const t of triggers)await db.exec(`ALTER TABLE collection."${t.relname}" DISABLE TRIGGER "${t.tgname}"`)
  const insertRows=async(source,target,rows,map)=>{
   const result={source,target,total:rows.length,accepted:0,rejected:0,errors:{},examples:[]};results.push(result)
   for(let index=0;index<rows.length;index++){
    try{
     const values=map(rows[index]),keys=Object.keys(values)
     const sql=`INSERT INTO ${target} (${keys.map(k=>'"'+k+'"').join(',')}) OVERRIDING SYSTEM VALUE VALUES (${keys.map((_,i)=>'$'+(i+1)).join(',')}) RETURNING *`
     const saved=(await db.query(sql,Object.values(values))).rows[0]
     for(const key of keys){
      if(['dedupe_key','revision'].includes(key)||values[key]===null)continue
      const original=values[key],actual=saved[key]
      if(typeof actual==='string'&&typeof original==='string'&&original!==actual&&!key.endsWith('_at')&&!key.endsWith('_date'))changes.push({source,row:index+1,field:key})
     }
     result.accepted++
    }catch(e){
     result.rejected++;const code=e.code||'mapping_error';result.errors[code]=(result.errors[code]||0)+1
     // Never persist database error messages/details: they can contain row contents or credentials.
     if(result.examples.length<12)result.examples.push({row:index+1,code,constraint:e.constraint||null})
    }
   }
   block('rows_rejected',result.rejected,{source})
   return result
  }
  const users=tables.get('auth.users').rows
  report.passwordFormats={bcrypt:users.filter(u=>/^\$2[aby]\$/.test(u.encrypted_password||'')).length,other:users.filter(u=>u.encrypted_password&&!/^\$2[aby]\$/.test(u.encrypted_password)).length,empty:users.filter(u=>!u.encrypted_password).length}
  block('password_compatibility_unresolved',users.filter(u=>u.encrypted_password).length)
  block('deleted_or_banned_accounts_need_mapping',users.filter(u=>u.deleted_at||u.banned_until).length)
  await insertRows('auth.users','accounts.users',users,u=>({id:u.id,email:u.email,password_hash:options.passwords?u.encrypted_password:null,email_verified_at:u.email_confirmed_at,created_at:u.created_at,disabled_at:u.deleted_at||((u.banned_until&&new Date(u.banned_until)>new Date())?u.banned_until:null)}))
  for(const [source,target,mapping] of plans){
   const table=tables.get(source);if(!table)continue
   consumed.add(source)
   if(source==='collection_private.announcement_reads')continue // Rebuilt as read for all imported users below.
   const unmapped=table.columns.filter(c=>!Object.values(mapping).includes(c)&&!(source==='collection_private.announcements'&&c==='deleted_at'))
   if(unmapped.length&&table.rows.length)block('source_columns_need_mapping',table.rows.length,{source,columns:unmapped})
   const rows=source.endsWith('item_comments')?[...table.rows].sort((a,b)=>Number(Boolean(a.parent_id))-Number(Boolean(b.parent_id))||Number(BigInt(a.id)-BigInt(b.id))):table.rows
   // Do not accidentally resurrect removed announcements.
   if(source==='collection_private.announcements')report.deletedAnnouncementsExcluded=rows.filter(r=>r.deleted_at).length
   const active=rows.filter(r=>!source.endsWith('.announcements')||!r.deleted_at)
   const announcementIds=new Map(active.map((r,i)=>[r.id,String(i+1)]))
   await insertRows(source,target,active,r=>{
    const mapped=source==='public.items'?mapLegacyItem(r):r
    const values=Object.fromEntries(Object.entries(mapping).filter(([,from])=>table.columns.includes(from)).map(([to,from])=>[to,mapped[from]]))
    if(source==='collection_private.announcements')values.id=announcementIds.get(r.id)
    return values
   })
  }
  await db.exec('INSERT INTO collection.announcement_reads(user_id,announcement_id) SELECT u.id,a.id FROM accounts.users u CROSS JOIN collection.announcements a')
  report.announcementsMarkedRead=(await db.query('SELECT count(*)::int AS n FROM collection.announcement_reads')).rows[0].n
  const items=tables.get('public.items').rows
  report.approvedMappings={bookCategories:items.filter(i=>bookGenres.has(i.category)).length,statuses:items.filter(i=>mapLegacyItem(i).status!==i.status).length,announcementReads:'all_imported_users'}
  block('legacy_categories_need_decision',items.filter(i=>!['kitap','film','dizi','muzik'].includes(mapLegacyItem(i).category)).length)
  const favorites=new Map()
  for(const i of items)if(i.featured_at)favorites.set(i.user_id,(favorites.get(i.user_id)||0)+1)
  block('accounts_with_more_than_four_favorites',[...favorites.values()].filter(n=>n>4).length)
  block('profile_photo_files_not_imported',tables.get('public.profiles').rows.filter(p=>p.avatar_path).length)
  block('field_normalizations_need_review',changes.length)
  report.notImported=[]
  for(const [name,table] of tables){
   if(consumed.has(name)||!table.rows.length)continue
   const kind=name.startsWith('auth.')?'old_auth_state_excluded':name.startsWith('storage.')?'storage_files_separate':'mapping_pending'
   report.notImported.push({table:name,count:table.rows.length,reason:kind})
   if(kind==='mapping_pending')block('table_mapping_pending',table.rows.length,{source:name})
  }
  // A successful insert count is not sufficient to claim a complete migration.
  block('fresh_backup_and_storage_rehearsal_required',1)
  report.syntheticNotifications=(await db.query('SELECT count(*)::int AS n FROM collection.notifications')).rows[0].n
  report.syntheticActivity=(await db.query('SELECT count(*)::int AS n FROM collection.access_activity')).rows[0].n
  report.targetRuntimeChecks={directUserReadDenied:false,directItemReadDenied:false}
  if(options.finish)await options.finish(db,report)
  await db.exec('SET ROLE collection_app')
  for(const [key,table] of [['directUserReadDenied','accounts.users'],['directItemReadDenied','collection.items']]){
   try{await db.query(`SELECT * FROM ${table} LIMIT 1`)}catch(e){report.targetRuntimeChecks[key]=e.code==='42501'}
  }
  return report
 }finally{if(!options.db)await db.close()}
}
export async function run(backupDirectory){
 const input=path.resolve(backupDirectory),file=path.join(input,'data.sql')
 if((await stat(file)).size>256*1024*1024)throw new Error('backup_too_large_for_memory_rehearsal')
 const bytes=await readFile(file),sha256=createHash('sha256').update(bytes).digest('hex')
 const checksums=await readFile(path.join(input,'checksums.csv'),'utf8')
 const expected=checksums.split(/\r?\n/).map(line=>line.match(/^"([0-9a-fA-F]{64})","data\.sql"$/)).find(Boolean)?.[1]
 if(!expected||expected.toLowerCase()!==sha256)throw new Error('backup_checksum_mismatch')
 const report=await rehearse(parseCopy(bytes.toString('utf8')))
 report.checkedAt=new Date().toISOString();report.sourceSha256=sha256
 const output=path.resolve('backups','rehearsal-'+new Date().toISOString().replace(/[:.]/g,'-'))
 await mkdir(output,{recursive:true})
 await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2),{flag:'wx'})
 console.log(JSON.stringify({report:path.join(output,'report.json'),readyForCutover:false,tables:report.tables.map(({source,total,accepted,rejected})=>({source,total,accepted,rejected})),blockers:report.blockers},null,2))
 return report
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 if(process.argv.length!==3){console.error('Usage: node scripts/migration-rehearsal.mjs <backup-veritabani-directory>');process.exitCode=1}
 else try{await run(process.argv[2])}catch{console.error('Rehearsal failed. Check backup format/checksum and local dependencies. No remote changes were made.');process.exitCode=1}
}
