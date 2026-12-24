import { useEffect,useRef,useState } from 'react'
import { t } from '../i18n/index.js'
let ready
function loadApi(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(ready)return ready
 ready=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  const timer=setTimeout(()=>{script.remove();ready=null;reject(new Error(t('Oynatıcı yüklenemedi.')))},15000)
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT)}
  script.src='https://www.youtube.com/iframe_api';script.async=true
  script.onerror=()=>{clearTimeout(timer);script.remove();ready=null;reject(new Error(t('Oynatıcı yüklenemedi.')))}
  document.head.appendChild(script)
 });return ready
}
export default function YouTubeFrame({videoId,title,onEnded,autoPlay=false}){
 const host=useRef(null),ended=useRef(onEnded);ended.current=onEnded
 const [error,setError]=useState('')
 useEffect(()=>{
  let disposed=false,player
  const container=host.current,iframe=document.createElement('iframe')
  iframe.className='independent-music-video';iframe.title=title
  iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin'
  iframe.src='https://www.youtube-nocookie.com/embed/'+videoId+'?enablejsapi=1&playsinline=1&origin='+encodeURIComponent(window.location.origin)
  container.appendChild(iframe);setError('')
  loadApi().then(YT=>{if(disposed)return;player=new YT.Player(iframe,{events:{onReady:event=>{if(autoPlay)event.target.playVideo()},onStateChange:event=>{if(!disposed&&event.data===0)ended.current?.()},onError:()=>{if(!disposed)setError(t('Video oynatılamıyor. Başka video seçebilir veya sonraki şarkıya geçebilirsin.'))},onAutoplayBlocked:()=>{if(!disposed)setError(t('Devam etmek için oynatıcıdaki oynat tuşuna dokun.'))}}})}).catch(err=>{if(!disposed)setError(err.message)})
  return()=>{disposed=true;player?.destroy();container.replaceChildren()}
 },[videoId,title,autoPlay])
 return <><div ref={host}/>{error&&<p role="status">{error}</p>}</>
}
