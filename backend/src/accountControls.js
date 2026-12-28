import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'
export function createAccountControls(pool,{origin}){
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/accounts/'.length),read=op==='lookup'
   if(!['lookup','save','delete'].includes(op))throw fail(404,'İşlem bulunamadı.')
   if(req.method!==(read?'GET':'POST'))throw fail(405,'Bu yöntem desteklenmiyor.')
   if(!read&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'=')),token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   let data=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(!read){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>2048)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   const flags=['block_items','block_comments','block_reactions','disabled'],allowed=read?['username']:op==='delete'?['user_id','username']:['user_id','revision',...flags]
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!allowed.includes(k)))throw fail(400,'Geçersiz alan.')
   if(read){if(typeof data.username!=='string'||data.username.trim().length<3||data.username.length>30)throw fail(400,'Kullanıcı adını yaz.')}
   else if(op==='delete'){if(typeof data.user_id!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.user_id)||typeof data.username!=='string'||data.username.length>30)throw fail(400,'Geçersiz hesap silme isteği.')}
   else if(typeof data.user_id!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.user_id)||!Number.isInteger(data.revision)||data.revision<1||data.revision>2147483647||flags.some(k=>typeof data[k]!=='boolean'))throw fail(400,'Geçersiz hesap ayarı.')
   const r=await pool.query('SELECT collection.account_controls($1,$2,$3) AS result',[createHash('sha256').update(token).digest('hex'),op,JSON.stringify(data)])
   res.end(JSON.stringify(r.rows[0].result))
  }catch(e){noteError(e);res.statusCode=e.status||({P0400:400,P0401:401,P0403:403,P0404:404,P0409:409})[e.code]||503;res.end(JSON.stringify({error:res.statusCode===503?'Hesap işlemi tamamlanamadı.':e.message}))}
 }
}
