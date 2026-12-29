import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'
import { findBlockedWord } from './word-filter.js'

export function createDiscussions(pool, { origin }) {
  const cookieName = new URL(origin).protocol === 'https:' ? '__Host-koleksiyonum_session' : 'koleksiyonum_dev_session'
  const fail = (status, message) => Object.assign(new Error(message), {status})
  return async (req,res,path) => {
    try {
      const op = path.slice('/api/collection/discussions/'.length)
      const fields = {summary:['item_ids'],list:['item_id','after_thread','after_id'],mine:['q','category','place','sort','page'],liked:['q','category','sort','page'],add:['item_id','body','anonymous','spoiler','parent_id'],delete:['comment_id'],item_vote:['item_id','reaction'],comment_vote:['comment_id','reaction']}[op]
      if (!fields) throw fail(404,'İşlem bulunamadı.')
      const read = ['summary','list','mine','liked'].includes(op)
      if (req.method !== (read?'GET':'POST')) {res.setHeader('Allow',read?'GET':'POST');throw fail(405,'Bu yöntem desteklenmiyor.')}
      if (!read && (req.headers.origin!==origin || req.headers['sec-fetch-site']==='cross-site')) throw fail(403,'İstek kaynağına izin verilmiyor.')
      const cookies=(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='))
      const token=cookies.length===1?cookies[0].slice(cookieName.length+1):''
      if(!/^[a-f0-9]{64}$/.test(token)) throw fail(401,'Lütfen giriş yap.')
      const hash=createHash('sha256').update(token).digest('hex')
      const actor=(await pool.query('SELECT collection.require_actor($1) AS id',[hash])).rows[0].id
      let data=Object.fromEntries(new URL(req.url,origin).searchParams)
      if(!read) {
        if(req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(415,'JSON gerekli.')
        const chunks=[];let size=0
        for await(const chunk of req){size+=chunk.length;if(size>262144)throw fail(413,'İstek çok büyük.');chunks.push(chunk)}
        try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail(400,'Geçersiz JSON.')}
      }
      if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>!fields.includes(k)))throw fail(400,'Geçersiz alan.')
      const id=value=>typeof value==='string'&&/^[1-9]\d{0,18}$/.test(value)&&BigInt(value)<=9223372036854775807n
      for(const key of ['item_id','comment_id']) if(fields.includes(key)&&!id(data[key]))throw fail(400,'Geçersiz kayıt.')
      for(const key of ['after_id','after_thread']) if(data[key]!==undefined && data[key]!=='0'&&!id(data[key]))throw fail(400,'Geçersiz sayfa.')
      if(data.page!==undefined&&!/^[1-9]\d{0,4}$/.test(data.page))throw fail(400,'Geçersiz sayfa.')
      if(op==='summary') {
        data.item_ids=typeof data.item_ids==='string'&&data.item_ids?data.item_ids.split(','):[]
        if(data.item_ids.length>100||data.item_ids.some(value=>!id(value)))throw fail(400,'Geçersiz içerik listesi.')
      }
      if(op==='add'&&(typeof data.body!=='string'||['anonymous','spoiler'].some(key=>data[key]!==undefined&&typeof data[key]!=='boolean')||(data.parent_id!=null&&!id(data.parent_id))))throw fail(400,'Geçersiz yorum.')
      if(op.endsWith('_vote')&&![null,1,-1].includes(data.reaction))throw fail(400,'Geçersiz tepki.')
      if(!read) {
        const limit=await pool.query('SELECT accounts.consume_auth_limit($1,$2) AS allowed',['discussion:'+actor,100])
        if(!limit.rows[0].allowed){res.setHeader('Retry-After','900');throw fail(429,'Çok sık işlem yaptın. Biraz sonra tekrar dene.')}
      }
      if(op==='add') {
        const words=(await pool.query('SELECT collection.blocked_word_list() AS words')).rows[0].words
        if(findBlockedWord(data.body,words))throw fail(400,'Yorumunda uygun olmayan bir ifade var. Düzeltip tekrar gönderebilirsin.')
      }
      const own={mine:'comments',liked:'liked'}[op]
      const result=own
        ? await pool.query('SELECT collection.my_engagement($1,$2,$3) AS result',[hash,own,JSON.stringify(data)])
        : await pool.query('SELECT collection.discussion($1,$2,$3) AS result',[hash,op,JSON.stringify(data)])
      res.end(JSON.stringify(result.rows[0].result))
    }catch(error){ noteError(error)
      res.statusCode=error.status||({P0400:400,P0401:401,P0403:403,P0404:404,P0409:409})[error.code]||(error.code?.startsWith('22')?400:503)
      res.end(JSON.stringify({error:res.statusCode===503?'İşlem tamamlanamadı. Tekrar dene.':res.statusCode===400&&!error.status&&!error.code?.startsWith('P')?'Geçersiz bilgi.':error.message}))
    }
  }
}
