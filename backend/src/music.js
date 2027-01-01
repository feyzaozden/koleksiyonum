import { createHash } from 'node:crypto'
import { createMusicCatalog } from './music-catalog.js'
import { noteError } from './errorLog.js'
export function createMusic(pool,{origin,musicCatalog=createMusicCatalog()}){
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/music/'.length),fields={search:['source','q','page'],play:['item_id'],add:['source','id','release_id','note','note_spoiler','rating'],video:['item_id','revision','video_id'],edit:['item_id','revision','note','note_spoiler','rating']}[op]
   if(!fields)throw fail(404,'İşlem bulunamadı.')
   const read=['search','play'].includes(op)
   if(req.method!==(read?'GET':'POST')){res.setHeader('Allow',read?'GET':'POST');throw fail(405,'Bu yöntem desteklenmiyor.')}
   if(!read&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='))
   const token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   const hash=createHash('sha256').update(token).digest('hex')
   const actor=(await pool.query('SELECT collection.require_actor($1) AS id',[hash])).rows[0].id
   let data=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(!read){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>16384)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!fields.includes(k)))throw fail(400,'Geçersiz alan.')
   if(fields.includes('item_id')&&(typeof data.item_id!=='string'||!/^[1-9]\d{0,18}$/.test(data.item_id)||BigInt(data.item_id)>9223372036854775807n))throw fail(400,'Geçersiz şarkı.')
   if(fields.includes('revision')&&(!Number.isInteger(data.revision)||data.revision<1||data.revision>2147483647))throw fail(400,'Güncel şarkı sürümü gerekli.')
   if(data.note!=null&&(typeof data.note!=='string'||data.note.length>3000))throw fail(400,'Not en fazla 3000 karakter olabilir.')
   if(data.note_spoiler!==undefined&&typeof data.note_spoiler!=='boolean')throw fail(400,'Geçersiz alan.')
   if(data.rating!=null&&(!Number.isInteger(data.rating)||data.rating<1||data.rating>10))throw fail(400,'Puan 1–10 arasında olmalı.')
   if(op==='play'){
    const result=await pool.query('SELECT collection.music_item($1,$2,false) AS item',[hash,data.item_id]);res.end(JSON.stringify(result.rows[0]));return
   }
   if(['video','edit'].includes(op))await pool.query('SELECT collection.music_item($1,$2,true)',[hash,data.item_id])
   const limit=await pool.query('SELECT accounts.consume_auth_limit($1,$2) AS allowed',['music:'+actor,100])
   if(!limit.rows[0].allowed){res.setHeader('Retry-After','900');throw fail(429,'Çok sık müzik araması yaptın. Biraz sonra tekrar dene.')}
   if(op==='search'){res.end(JSON.stringify(await musicCatalog(data.source,{q:data.q,page:data.page})));return}
   let metadata=null
   if(op==='video'){
    if(typeof data.video_id!=='string')throw fail(400,'Video seç.')
    metadata=await musicCatalog('youtube',{id:data.video_id})
   }
   if(op==='add'){
    if(typeof data.id!=='string')throw fail(400,'Aramadan şarkı seç.')
    metadata=await musicCatalog(data.source,{id:data.id,release_id:data.release_id})
   }
   const personal=Object.fromEntries(['note','note_spoiler','rating'].filter(k=>Object.hasOwn(data,k)).map(k=>[k,data[k]]))
   const result=await pool.query('SELECT collection.music_write($1,$2,$3,$4,$5) AS item',[hash,data.item_id||null,data.revision||null,JSON.stringify(personal),metadata?JSON.stringify(metadata):null])
   res.statusCode=op==='add'?201:200;res.end(JSON.stringify(result.rows[0]))
  }catch(error){ noteError(error)
   res.statusCode=error.status||({P0400:400,P0401:401,P0403:403,P0404:404,P0409:409,P0429:429,'23505':409})[error.code]|| (error.code?.startsWith('22')||['23514','23502'].includes(error.code)?400:503)
   res.end(JSON.stringify({error:error.code==='23505'?'Bu şarkı zaten listende.':res.statusCode===503?'Müzik servisine ulaşılamadı. Biraz sonra tekrar dene.':error.status||error.code?.startsWith('P')?error.message:'Şarkı bilgilerini kontrol et.'}))
  }
 }
}
