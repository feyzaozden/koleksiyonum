import { createHash } from 'node:crypto'

// Aylık mektup: son mektup, tek mektup, açıldı bilgisi ve Profilim'deki ayar.
export function createLetters(pool,{origin}) {
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 const fields={latest:[],get:['id'],open:['id'],settings:[],'settings-save':['mode']}
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/letters/'.length),allowed=fields[op]
   if(!allowed)throw fail(404,'İşlem bulunamadı.')
   const method=['open','settings-save'].includes(op)?'POST':'GET'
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
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!allowed.includes(k)))throw fail(400,'Geçersiz alan.')
   if(allowed.includes('id')&&!(typeof data.id==='string'&&/^[1-9]\d{0,18}$/.test(data.id)&&BigInt(data.id)<=9223372036854775807n))throw fail(400,'Geçersiz mektup.')
   if(allowed.includes('mode')&&!['both','site','off'].includes(data.mode))throw fail(400,'Geçersiz mektup ayarı.')
   const result=await pool.query('SELECT collection.letters($1,$2,$3) AS result',[hash,op,JSON.stringify(data)])
   res.end(JSON.stringify(result.rows[0].result))
  }catch(error){
   res.statusCode=error.status||({P0400:400,P0401:401,P0403:403,P0404:404})[error.code]||503
   res.end(JSON.stringify({error:res.statusCode===503?'Mektup yüklenemedi. Tekrar dene.':error.message}))
  }
 }
}

// Dakikada bir, zamanı gelen mektupları hazırlar. Mektup anı veritabanında hesaplanır
// (ayın son günü 12:00, İstanbul); aynı mektup iki kez oluşmaz.
export function startLetterSchedule(pool,{every=60000,log=console}={}) {
 let running=false
 const tick=async()=>{
  if(running)return
  running=true
  try{
   const result=await pool.query('SELECT collection.deliver_due_letters() AS made')
   const made=result.rows[0]?.made
   if(made)log.log(`Monthly letters prepared: ${made}`)
  }catch{log.error('Monthly letter delivery failed')}
  finally{running=false}
 }
 tick()
 const timer=setInterval(tick,every)
 timer.unref?.()
 return ()=>clearInterval(timer)
}
