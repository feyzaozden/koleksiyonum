import { createHash, randomBytes } from 'node:crypto'
import { buildLetterEmail } from './letter-mail.js'
import { noteError, recordError } from './errorLog.js'

const sha = value => createHash('sha256').update(value).digest('hex')

// Bir mektubu e-postayla gönderir. Her e-postada yeni bir abonelikten çıkma bağlantısı olur.
async function mailLetter(pool, mail, origin, { userId, email, name, lang, period, data, idempotencyKey, preview = false }) {
 const token = randomBytes(32).toString('hex')
 await pool.query('SELECT collection.add_letter_unsubscribe_token($1,$2)', [userId, sha(token)])
 const unsubscribeUrl = `${origin}/api/collection/letters/unsubscribe?token=${token}${lang === 'en' ? '&lang=en' : ''}`
 const openUrl = `${origin}/collection-app/#ana-sayfa`
 const message = buildLetterEmail({ name, period, data, lang, openUrl, unsubscribeUrl, preview })
 return mail.sendMessage({ to: email, ...message, idempotencyKey,
  headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } })
}

// Kuyruktaki mektup e-postalarını gönderir. Başarısız olan bir sonraki turda yeniden denenir (en fazla 3 kez).
export async function sendLetterEmails(pool, mail, origin, log = console) {
 const result = await pool.query('SELECT * FROM collection.claim_letter_emails()')
 let sent = 0
 for (const row of result.rows) {
  try {
   await mailLetter(pool, mail, origin, { userId: row.user_id, email: row.email, name: row.name, lang: row.lang, period: row.period, data: row.data, idempotencyKey: `letter/${row.letter_id}` })
   // İzin listesindeki adresler dışında (test sitesi) e-posta gönderilmez; mektup yine "işlendi" sayılır.
   await pool.query('SELECT collection.mark_letter_emailed($1)', [row.letter_id])
   sent++
  } catch (error) { await recordError(pool, { source: 'Aylık mektup e-postası', error, log }) }
 }
 return sent
}

const page = (lang, title, body, form = '') => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f2f3f5;color:#111318;font-family:system-ui,sans-serif;">
<main style="max-width:440px;margin:24px;padding:32px;border-radius:22px;background:#fff;">
<div style="font-weight:700;font-size:19px;letter-spacing:-0.03em;">koleksiyonum.</div>
<h1 style="margin:24px 0 8px;font-size:22px;font-weight:600;">${title}</h1><p style="margin:0;line-height:1.6;color:#4f535c;">${body}</p>${form}
</main></body></html>`

// Aylık mektup: son mektup, tek mektup, açıldı bilgisi, Profilim'deki ayar, yönetici önizlemesi ve abonelikten çıkma.
export function createLetters(pool,{origin,realMail=null}) {
 const cookieName=new URL(origin).protocol==='https:'?'__Host-koleksiyonum_session':'koleksiyonum_dev_session'
 const fail=(status,message)=>Object.assign(new Error(message),{status})
 const fields={latest:[],get:['id'],open:['id'],settings:[],'settings-save':['mode','lang'],preview:[],'preview-mail':[]}
 // Giriş gerektirmez: e-postadaki bağlantı. GET yalnızca onay sayfası gösterir (bağlantı tarayıcıları bir şey değiştirmesin);
 // POST kapatır. E-posta programlarının "Aboneliği iptal et" düğmesi doğrudan POST gönderir.
 async function unsubscribe(req,res){
  const url=new URL(req.url,origin),token=url.searchParams.get('token')||'',en=url.searchParams.get('lang')==='en',lang=en?'en':'tr'
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  if(!/^[a-f0-9]{64}$/.test(token)){res.statusCode=400;res.end(page(lang,en?'Link not valid':'Bağlantı geçersiz',en?'This link is not valid.':'Bu bağlantı geçerli değil.'));return}
  if(req.method==='GET'){
   const action=`/api/collection/letters/unsubscribe?token=${token}${en?'&lang=en':''}`
   res.end(page(lang,en?'Stop monthly letter e-mails?':'Aylık mektup e-postaları kapatılsın mı?',
    en?'Your letter will still appear on the site; only the e-mails stop. You can turn them back on under My profile › Monthly letter.':'Mektubun sitede gelmeye devam eder; yalnızca e-postalar durur. İstersen Profilim › Aylık mektup bölümünden yeniden açabilirsin.',
    `<form method="post" action="${action}" style="margin-top:24px;"><button type="submit" style="height:44px;padding:0 20px;border:0;border-radius:14px;background:#18181b;color:#fff;font:inherit;font-weight:600;cursor:pointer;">${en?'Stop e-mails':'E-postaları kapat'}</button></form>`))
   return
  }
  if(req.method!=='POST'){res.statusCode=405;res.setHeader('Allow','GET, POST');res.end(page(lang,en?'Not supported':'Desteklenmiyor',''));return}
  let size=0;for await(const chunk of req){size+=chunk.length;if(size>1024)break}
  const result=await pool.query('SELECT collection.unsubscribe_letters($1) AS ok',[sha(token)])
  if(!result.rows[0]?.ok){res.statusCode=404;res.end(page(lang,en?'Link not valid':'Bağlantı geçersiz',en?'This link is not valid any more.':'Bu bağlantı artık geçerli değil.'));return}
  res.end(page(lang,en?'E-mails stopped':'E-postalar kapatıldı',en?'You will no longer receive monthly letter e-mails. Your letter still appears on the site.':'Artık aylık mektup e-postası almayacaksın. Mektubun sitede görünmeye devam eder.'))
 }
 return async(req,res,path)=>{
  try{
   const op=path.slice('/api/collection/letters/'.length)
   if(op==='unsubscribe')return await unsubscribe(req,res)
   const allowed=fields[op]
   if(!allowed)throw fail(404,'İşlem bulunamadı.')
   const method=['open','settings-save','preview-mail'].includes(op)?'POST':'GET'
   if(req.method!==method){res.setHeader('Allow',method);throw fail(405,'Bu yöntem desteklenmiyor.')}
   if(method==='POST'&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))throw fail(403,'İstek kaynağına izin verilmiyor.')
   const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='))
   const token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
   if(!/^[a-f0-9]{64}$/.test(token))throw fail(401,'Lütfen giriş yap.')
   const hash=sha(token)
   let data=Object.fromEntries(new URL(req.url,origin).searchParams)
   if(method==='POST'){
    if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>1024)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
   }
   if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!allowed.includes(k)))throw fail(400,'Geçersiz alan.')
   if(allowed.includes('id')&&!(typeof data.id==='string'&&/^[1-9]\d{0,18}$/.test(data.id)&&BigInt(data.id)<=9223372036854775807n))throw fail(400,'Geçersiz mektup.')
   if(op==='settings-save'&&(data.mode===undefined&&data.lang===undefined||data.mode!==undefined&&!['both','site','off'].includes(data.mode)||data.lang!==undefined&&!['tr','en'].includes(data.lang)))throw fail(400,'Geçersiz mektup ayarı.')
   const result=(await pool.query('SELECT collection.letters($1,$2,$3) AS result',[hash,op,JSON.stringify(data)])).rows[0].result
   if(op==='preview-mail'){
    // Yönetici kendine örnek e-posta gönderir; yalnızca kendi adresine gider.
    if(!realMail)throw fail(503,'E-posta gönderimi bu ortamda kapalı.')
    const sent=await mailLetter(pool,realMail,origin,{userId:result.user_id,email:result.email,name:result.name,lang:result.lang,period:result.letter.period,data:result.letter.data,preview:true})
    if(!sent)throw fail(403,'Bu test ortamında e-posta yalnızca izin verilen adreslere gider.')
    res.end(JSON.stringify({sent:true,email:result.email}));return
   }
   res.end(JSON.stringify(result))
  }catch(error){ noteError(error)
   res.statusCode=error.status||({P0400:400,P0401:401,P0403:403,P0404:404})[error.code]||503
   res.end(JSON.stringify({error:res.statusCode===503&&!error.status?'Mektup yüklenemedi. Tekrar dene.':error.message}))
  }
 }
}

// Dakikada bir, zamanı gelen mektupları hazırlar ve e-postalarını gönderir. Mektup anı veritabanında
// hesaplanır (ayın son günü 12:00, İstanbul); aynı mektup iki kez oluşmaz, aynı e-posta iki kez gitmez.
export function startLetterSchedule(pool,{every=60000,mail=null,origin='',log=console}={}) {
 let running=false
 const tick=async()=>{
  if(running)return
  running=true
  try{
   const result=await pool.query('SELECT collection.deliver_due_letters() AS made')
   const made=result.rows[0]?.made
   if(made)log.log(`Monthly letters prepared: ${made}`)
   if(mail){const sent=await sendLetterEmails(pool,mail,origin,log);if(sent)log.log(`Monthly letter e-mails sent: ${sent}`)}
  }catch (error) { await recordError(pool, { source: 'Aylık mektup hazırlama', error, log }) }
  finally{running=false}
 }
 tick()
 const timer=setInterval(tick,every)
 timer.unref?.()
 return ()=>clearInterval(timer)
}
