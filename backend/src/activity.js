import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'
export function createActivity(pool,{origin}){
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/activity/'.length),read=['list','errors','shared'].includes(op)
   if(!['list','errors','shared','visit'].includes(op))throw fail(404,'İşlem bulunamadı.')
   if(req.method!==(read?'GET':'POST'))throw fail(405,'Bu yöntem desteklenmiyor.')
   if(!read&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'=')),token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   const hash=createHash('sha256').update(token).digest('hex')
   let data=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(!read){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>1024)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   const allowed=['errors','shared'].includes(op)?[]:read?['username','action','before_id']:['document_id','navigation_kind']
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!allowed.includes(k)))throw fail(400,'Geçersiz alan.')
   if(op==='shared'){
    const r=await pool.query('SELECT collection.shared_items($1) AS result',[hash]);res.end(JSON.stringify(r.rows[0].result))
   }else if(op==='errors'){
    const r=await pool.query('SELECT collection.server_errors($1) AS result',[hash]);res.end(JSON.stringify(r.rows[0].result))
   }else if(read){
    if(data.username!==undefined&&(typeof data.username!=='string'||data.username.length>30))throw fail(400,'Geçersiz kullanıcı adı.')
    if(data.action!==undefined&&!['','account_created','auth_login','site_opened','page_reloaded','item_added','item_updated','item_deleted','comment_added','reply_added','comment_deleted','item_reaction','comment_reaction','friend_requested','friend_accepted','friend_removed','account_controls_changed','account_deleted'].includes(data.action))throw fail(400,'Geçersiz filtre.')
    if(data.before_id!==undefined&&(typeof data.before_id!=='string'||!/^[1-9]\d{0,18}$/.test(data.before_id)||BigInt(data.before_id)>9223372036854775807n))throw fail(400,'Geçersiz sayfa.')
    const r=await pool.query('SELECT collection.access_history($1,$2,$3,$4) AS result',[hash,data.username||'',data.action||'',data.before_id||null]);res.end(JSON.stringify(r.rows[0].result))
   }else{
    if(typeof data.document_id!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.document_id)||!['navigate','reload','back_forward'].includes(data.navigation_kind))throw fail(400,'Geçersiz ziyaret bilgisi.')
    await pool.query('SELECT collection.access_visit($1,$2,$3)',[hash,data.document_id,data.navigation_kind]);res.end('{"ok":true}')
   }
  }catch(e){noteError(e);res.statusCode=e.status||({P0400:400,P0401:401,P0403:403,P0429:429})[e.code]||503;res.end(JSON.stringify({error:res.statusCode===503?'Aktivite işlemi tamamlanamadı.':e.message}))}
 }
}
