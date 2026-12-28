import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'

export function createNotifications(pool,{origin}) {
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/notifications/'.length)
   const fields={list:['before_id'],count:[],read:['id'],read_all:[],target:['id']}[op]
   if(!fields)throw fail(404,'İşlem bulunamadı.')
   const method=op==='read'||op==='read_all'?'POST':'GET'
   if(req.method!==method){res.setHeader('Allow',method);throw fail(405,'Bu yöntem desteklenmiyor.')}
   if(method==='POST'&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='))
   const token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   const hash=createHash('sha256').update(token).digest('hex')
   let data=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(method==='POST'){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>1024)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!fields.includes(k)))throw fail(400,'Geçersiz alan.')
   const id=value=>typeof value==='string'&&/^[1-9]\d{0,18}$/.test(value)&&BigInt(value)<=9223372036854775807n
   if(fields.includes('id')&&!id(data.id))throw fail(400,'Geçersiz bildirim.')
   if(data.before_id!==undefined&&!id(data.before_id))throw fail(400,'Geçersiz sayfa.')
   const result=await pool.query('SELECT collection.notifications($1,$2,$3) AS result',[hash,op,JSON.stringify(data)])
   res.end(JSON.stringify(result.rows[0].result))
  }catch(error){ noteError(error)
   res.statusCode=error.status||({P0400:400,P0401:401,P0403:403,P0404:404})[error.code]||503
   res.end(JSON.stringify({error:res.statusCode===503?'Bildirimler yüklenemedi. Tekrar dene.':error.message}))
  }
 }
}
