const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const VIDEO=/^[A-Za-z0-9_-]{11}$/
const fail=(status,message)=>Object.assign(new Error(message),{status})
export function createMusicCatalog({key=process.env.YOUTUBE_API_KEY,fetchImpl=fetch,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const cache=new Map();let queue=Promise.resolve(),last=0,pending=0
 async function get(url,mb=false){
  const cacheKey=url.toString(),hit=cache.get(cacheKey)
  if(hit?.until>Date.now())return hit.value
  const fetchData=async()=>{
   const cached=cache.get(cacheKey);if(cached?.until>Date.now())return cached.value
   if(mb){const delay=1100-(Date.now()-last);if(delay>0)await wait(delay);last=Date.now()}
   let response,data
   try{response=await fetchImpl(url,{headers:mb?{'User-Agent':'Koleksiyonum/1.0 (https://koleksiyonum.com.tr)',Accept:'application/json'}:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});if(response.ok)data=await response.json()}
   catch{throw fail(503,'Müzik servisine ulaşılamıyor. Biraz sonra tekrar dene.')}
   if(!response.ok)throw fail(response.status===429?429:503,'Müzik araması tamamlanamadı. Biraz sonra tekrar dene.')
   if(cache.size>=100)cache.delete(cache.keys().next().value)
   cache.set(cacheKey,{value:data,until:Date.now()+300000});return data
  }
  if(!mb)return fetchData()
  if(pending>=3)throw fail(429,'Müzik kataloğu yoğun. Biraz sonra tekrar dene.')
  pending++;const work=queue.then(fetchData);queue=work.catch(()=>{});try{return await work}finally{pending--}
 }
 function youtube(path,args){
  if(!key)throw fail(503,'YouTube araması henüz hazır değil.')
  return get(new URL('https://www.googleapis.com/youtube/v3/'+path+'?'+new URLSearchParams({...args,key})))
 }
 const summary=(recording,release)=>({source:'musicbrainz',id:recording.id,title:recording.title,
  creator:(recording['artist-credit']||[]).map(a=>(a.name||a.artist?.name||'')+(a.joinphrase||'')).join('')||null,
  album:release?.title||null,release_id:release?.id||null,year:(release?.date||recording['first-release-date']||'').slice(0,4)||null,
  duration_ms:Number.isInteger(recording.length)&&recording.length>=0&&recording.length<=2147483647?recording.length:null})
 return async(source,{q,id,release_id,page}={})=>{
  if(!['youtube','musicbrainz'].includes(source))throw fail(400,'Geçersiz müzik kaynağı.')
  if(id!=null){
   if(source==='youtube'){
    if(!VIDEO.test(id))throw fail(400,'Geçersiz video.')
    const data=await youtube('videos',{part:'snippet,status',id}),v=data.items?.find(v=>v.id===id)
    if(!v?.status?.embeddable||v.status.privacyStatus!=='public'||!v.snippet?.title)throw fail(400,'Bu video site içinde oynatılamıyor. Başka bir video seç.')
    return {source,id,title:v.snippet.title,creator:v.snippet.channelTitle||null,year:null,album:null,release_id:null,duration_ms:null}
   }
   if(!UUID.test(id)||(release_id!=null&&!UUID.test(release_id)))throw fail(400,'Geçersiz şarkı veya albüm.')
   const r=await get(new URL('https://musicbrainz.org/ws/2/recording/'+id+'?inc=artist-credits+releases&fmt=json'),true)
   const release=release_id?r.releases?.find(v=>v.id===release_id):null
   if(r.id!==id||!r.title||(release_id&&!release))throw fail(400,'Şarkı ve albüm eşleşmiyor.')
   return summary(r,release)
  }
  if(typeof q!=='string'||q.trim().length<2||q.trim().length>100|| (page!=null&&(typeof page!=='string'||page.length>256)))throw fail(400,'Arama için 2–100 karakter yaz.')
  if(source==='youtube'){
   const data=await youtube('search',{part:'snippet',q:q.trim(),type:'video',videoEmbeddable:'true',videoSyndicated:'true',safeSearch:'moderate',maxResults:'15',...(page?{pageToken:page}:{})})
   return {nextPage:data.nextPageToken||null,results:(data.items||[]).filter(v=>VIDEO.test(v.id?.videoId)).map(v=>({source,id:v.id.videoId,title:v.snippet.title,creator:v.snippet.channelTitle,album:null,release_id:null,year:null}))}
  }
  const escaped=q.replace(/[+\-!(){}[\]^"~*?:\\/|&]/g,' ').trim()
  const data=await get(new URL('https://musicbrainz.org/ws/2/recording?'+new URLSearchParams({query:escaped,fmt:'json',limit:'15'})),true)
  return {results:(data.recordings||[]).filter(r=>UUID.test(r.id)).flatMap(r=>{
   const releases=(r.releases||[]).filter(v=>UUID.test(v.id)).slice(0,3)
   return (releases.length?releases:[null]).map(release=>summary(r,release))
  }),nextPage:null}
 }
}
