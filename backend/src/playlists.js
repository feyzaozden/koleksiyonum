import { createHash } from 'node:crypto'
import { normalizePhoto } from './profile-photo.js'
import { noteError } from './errorLog.js'
const fail=(status,message)=>Object.assign(new Error(message),{status})
const fields={list:['user_id'],songs:['user_id','offset'],get:['id'],create:['name','description'],edit:['id','revision','name','description'],delete:['id','revision'],add:['id','revision','item_id'],remove:['id','revision','item_id'],cover:['id','revision']}
export function createPlaylists(pool,{origin}){
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/playlists/'.length),read=req.method==='GET',cover=op==='cover'
   if(!fields[op])throw fail(404,'İşlem bulunamadı.')
   if(cover?!['GET','PUT','DELETE'].includes(req.method):req.method!==(['list','songs','get'].includes(op)?'GET':'POST'))throw fail(405,'Bu yöntem desteklenmiyor.')
   if(!read&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(cookieName+'=')),token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   const hash=createHash('sha256').update(token).digest('hex')
   const actor=(await pool.query('SELECT collection.require_actor($1) AS id',[hash])).rows[0].id
   let d=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(!read&&!cover){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>16384)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{d=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   if(!d||Array.isArray(d)||typeof d!=='object'||Object.keys(d).some(k=>!fields[op].includes(k)))throw fail(400,'Geçersiz alan.')
   for(const key of ['id','item_id'])if(fields[op].includes(key)&&(typeof d[key]!=='string'||!/^[1-9]\d{0,18}$/.test(d[key])||BigInt(d[key])>9223372036854775807n))throw fail(400,'Geçersiz kayıt.')
   if(d.user_id!==undefined&&!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(d.user_id))throw fail(400,'Geçersiz kullanıcı.')
   if(!read&&fields[op].includes('revision')){if(cover)d.revision=Number(d.revision);if(!Number.isInteger(d.revision)||d.revision<1||d.revision>2147483647)throw fail(400,'Güncel liste sürümü gerekli.')}
   if(['create','edit'].includes(op)&&(typeof d.name!=='string'||!d.name.trim()||d.name.trim().length>100||typeof(d.description??'')!=='string'||(d.description||'').length>1000))throw fail(400,'Liste adı 1–100, açıklama en fazla 1000 karakter olmalı.')
   if(!read){const rate=await pool.query('SELECT accounts.consume_auth_limit($1,100) AS allowed',['playlist:'+actor]);if(!rate.rows[0].allowed)throw fail(429,'Çok sık işlem yaptın. Biraz sonra tekrar dene.')}
   if(cover){
    if(read){const r=await pool.query('SELECT collection.playlist_cover($1,$2) AS image',[hash,d.id]);if(!r.rows[0].image)throw fail(404,'Kapak yok.');res.setHeader('Content-Type','image/webp');res.end(Buffer.from(r.rows[0].image));return}
    const current=(await pool.query("SELECT collection.playlists($1,'get',$2) AS result",[hash,JSON.stringify({id:d.id})])).rows[0].result
    if(!current.own)throw fail(404,'Liste bulunamadı.')
    let image=null
    if(req.method==='PUT'){
     if(!['image/jpeg','image/png','image/webp'].includes(req.headers['content-type']))throw fail(415,'JPEG, PNG veya WebP seç.')
     const chunks=[];let size=0
     for await(const chunk of req){size+=chunk.length;if(size>5242880)throw fail(413,'Kapak en fazla 5 MB olabilir.');chunks.push(chunk)}
     image=await normalizePhoto(Buffer.concat(chunks))
    }
    await pool.query('SELECT collection.playlist_cover($1,$2,true,$3,$4)',[hash,d.id,d.revision,image]);res.end('{"ok":true}');return
   }
   const r=await pool.query('SELECT collection.playlists($1,$2,$3) AS result',[hash,op,JSON.stringify(d)])
   res.statusCode=op==='create'?201:200;res.end(JSON.stringify(r.rows[0].result))
  }catch(e){noteError(e);res.statusCode=e.status||({P0400:400,P0401:401,P0403:403,P0404:404,P0409:409,P0429:429})[e.code]||(e.code?.startsWith('22')||['23514','23502'].includes(e.code)?400:503);res.end(JSON.stringify({error:res.statusCode===503?'Liste işlemi tamamlanamadı. Tekrar dene.':e.status||e.code?.startsWith('P')?e.message:'Liste bilgilerini kontrol et.'}))}
 }
}
