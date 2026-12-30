import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'
export function createContent(pool,{origin}){
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 const fields={permission:[],privacy:[],count:[],list:['before_id'],read:['id'],create:['title','body','icon'],edit:['id','revision','title','body','icon'],delete:['id','revision'],'privacy-save':['revision','title','body','title_en','body_en']}
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/content/'.length),allowed=fields[op],read=['permission','privacy','count','list'].includes(op)
   if(!allowed)throw fail(404,'İşlem bulunamadı.')
   if(req.method!==(read?'GET':'POST'))throw fail(405,'Bu yöntem desteklenmiyor.')
   if(!read&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'=')),token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(op!=='privacy'&&!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   const hash=op==='privacy'?null:createHash('sha256').update(token).digest('hex')
   let data=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(!read){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>440000)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!allowed.includes(k)))throw fail(400,'Geçersiz alan.')
   const id=v=>typeof v==='string'&&/^[1-9]\d{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n
   if(allowed.includes('id')&&!id(data.id)||data.before_id!==undefined&&!id(data.before_id))throw fail(400,'Geçersiz duyuru.')
   if(allowed.includes('revision')&&(!Number.isInteger(data.revision)||data.revision<(op==='privacy-save'?0:1)||data.revision>2147483647))throw fail(400,'Güncel sürüm gerekli.')
   if(allowed.includes('title')&&(typeof data.title!=='string'||!data.title.trim()||Array.from(data.title.trim()).length>200||typeof data.body!=='string'||!data.body.trim()||Array.from(data.body.trim()).length>(op==='privacy-save'?50000:10000)))throw fail(400,'Başlık ve metin uzunluğunu kontrol et.')
   if(data.title_en!==undefined&&(typeof data.title_en!=='string'||Array.from(data.title_en.trim()).length>200)||data.body_en!==undefined&&(typeof data.body_en!=='string'||Array.from(data.body_en.trim()).length>50000))throw fail(400,'Başlık ve metin uzunluğunu kontrol et.')
   if(data.icon!==undefined&&(typeof data.icon!=='string'||Array.from(data.icon).length>16))throw fail(400,'Simge en fazla 16 karakter olabilir.')
   const r=await pool.query('SELECT collection.content($1,$2,$3) AS result',[hash,op,JSON.stringify(data)])
   res.statusCode=op==='create'?201:200;res.end(JSON.stringify(r.rows[0].result))
  }catch(e){noteError(e);res.statusCode=e.status||({P0400:400,P0401:401,P0403:403,P0404:404,P0409:409,'23514':400,'23502':400})[e.code]||503;res.end(JSON.stringify({error:res.statusCode===503?'İşlem tamamlanamadı. Tekrar dene.':e.status||e.code?.startsWith('P')?e.message:'Metin bilgilerini kontrol et.'}))}
 }
}
