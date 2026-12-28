import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'

export function createFavorites(pool,{origin}){
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/favorites/'.length),fields={list:['user_id'],add:['item_id'],remove:['item_id']}[op]
   if(!fields)throw fail(404,'İşlem bulunamadı.')
   const read=op==='list'
   if(req.method!==(read?'GET':'POST')){res.setHeader('Allow',read?'GET':'POST');throw fail(405,'Bu yöntem desteklenmiyor.')}
   if(!read&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='))
   const token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   const hash=createHash('sha256').update(token).digest('hex')
   let data=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(!read){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>1024)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!fields.includes(k)))throw fail(400,'Geçersiz alan.')
   if(!read&&(typeof data.item_id!=='string'||!/^[1-9]\d{0,18}$/.test(data.item_id)||BigInt(data.item_id)>9223372036854775807n))throw fail(400,'Geçersiz içerik.')
   if(data.user_id!==undefined&&(typeof data.user_id!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.user_id)))throw fail(400,'Geçersiz kullanıcı.')
   const result=await pool.query('SELECT collection.favorites($1,$2,$3) AS result',[hash,op,JSON.stringify(data)])
   res.end(JSON.stringify(result.rows[0].result))
  }catch(e){noteError(e);res.statusCode=e.status||({P0400:400,P0401:401,P0403:403,P0404:404,P0409:409})[e.code]||503;res.end(JSON.stringify({error:res.statusCode===503?'Favoriler güncellenemedi. Tekrar dene.':e.message}))}
 }
}
