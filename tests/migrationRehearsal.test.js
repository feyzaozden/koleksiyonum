import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decodeCopy,parseCopy,rehearse,mapLegacyItem } from '../scripts/migration-rehearsal.mjs'
const block=(table,columns,rows=[])=>`COPY "${table.split('.').join('"."')}" (${columns.map(c=>'"'+c+'"').join(', ')}) FROM stdin;\n${rows.map(r=>r.join('\t')+'\n').join('')}\\.\n`
const empty=()=>block('auth.users',['id'])+block('public.profiles',['id'])+block('public.items',['id'])
test('COPY reader preserves null, literal slashes, tabs/newlines and refuses truncated/ambiguous input',()=>{
 assert.equal(decodeCopy('\\N'),null)
 assert.equal(decodeCopy('\\\\N'),'\\N')
 assert.equal(decodeCopy('a\\tb\\nc\\r\\\\'), 'a\tb\nc\r\\')
 assert.equal(decodeCopy('\\101\\x42'),'AB')
 const text=empty()+block('storage.s3_parts',['part_number','name'],[['1','line\\nnext']])
 assert.equal(parseCopy(text).get('storage.s3_parts').rows[0].name,'line\nnext')
 assert.throws(()=>parseCopy(empty()+block('public.items',['id'])),/duplicate_copy/)
 assert.throws(()=>parseCopy(empty()+'COPY public.foo FROM stdin;'),/unsupported_copy/)
 assert.throws(()=>parseCopy(empty()+'COPY "public"."foo" ("id") FROM stdin;\n1\t2\n\\.\n'),/copy_width/)
 assert.throws(()=>parseCopy(empty()+'COPY "public"."foo" ("id") FROM stdin;\n1'),/truncated_copy/)
 assert.throws(()=>parseCopy(''),/required_tables/)
 // SQL from the source file is data, never executed by this reader.
 assert.equal(parseCopy('DROP SCHEMA collection CASCADE;\n'+empty()).size,3)
})
test('offline rehearsal reports rejected rows and dependencies without exposing private values or claiming readiness',async()=>{
 const user='11111111-1111-4111-8111-111111111111',secret='private-not-in-report'
 const source=block('auth.users',['id','email','encrypted_password','email_confirmed_at','created_at'],[[user,'private@example.test','$2b$fake','2026-01-01T00:00:00Z','2026-01-01T00:00:00Z']])+
 block('public.profiles',['id','username','display_name','bio'],[[user,'private_user','Private name',secret]])+
 block('public.items',['id','user_id','category','title','status','note'],[['1',user,'kitap','Valid title','bitti',secret],['2',user,'Unknown category','Legacy title','okunuyor',secret]])+
 block('public.item_reactions',['item_id','voter_id','reaction'],[['2',user,'1']])+
 block('collection_private.reaction_notifications',['id','title'],[['1',secret]])+
 block('collection_private.announcements',['id','title','body','published_at','updated_at','deleted_at'],[['legacy-active','News','Body','2026-01-01T00:00:00Z','2026-01-01T00:00:00Z','\\N'],['legacy-deleted','Removed','Body','2026-01-01T00:00:00Z','2026-01-01T00:00:00Z','2026-01-02T00:00:00Z']])+
 block('collection_private.announcement_reads',['user_id','announcement_id'],[[user,'legacy-deleted']])
 const r=await rehearse(parseCopy(source))
 assert.equal(r.readyForCutover,false)
 const items=r.tables.find(t=>t.source==='public.items');assert.equal(items.accepted,1);assert.equal(items.rejected,1)
 assert.equal(r.tables.find(t=>t.source==='public.item_reactions').rejected,1)
 assert.equal(r.syntheticNotifications,0);assert.equal(r.syntheticActivity,0)
 assert.equal(r.deletedAnnouncementsExcluded,1)
 assert.equal(r.announcementsMarkedRead,1)
 assert.equal(r.tables.find(t=>t.source==='collection_private.announcements').accepted,1)
 assert.ok(r.blockers.some(b=>b.code==='password_compatibility_unresolved'))
 assert.ok(r.blockers.some(b=>b.code==='legacy_categories_need_decision'))
 assert.ok(r.notImported.some(t=>t.table==='collection_private.reaction_notifications'))
 assert.deepEqual(r.targetRuntimeChecks,{directUserReadDenied:true,directItemReadDenied:true})
 const json=JSON.stringify(r)
 for(const value of [secret,user,'private@example.test','Private name','private_user','$2b$fake','Legacy title'])assert.ok(!json.includes(value))
})
test('approved mappings do not complete unfinished books or guess unknown categories',()=>{
 assert.deepEqual(mapLegacyItem({category:'Roman',status:'yarım kaldı'}),{category:'kitap',status:'devam'})
 assert.equal(mapLegacyItem({category:'Tarih',status:'okunacak'}).status,'bekliyor')
 assert.equal(mapLegacyItem({category:'kitap',status:'okundu'}).status,'bitti')
 assert.equal(mapLegacyItem({category:'film',status:'devam'}).status,'devam')
 assert.equal(mapLegacyItem({category:'unknown',status:'unknown'}).category,'unknown')
})
