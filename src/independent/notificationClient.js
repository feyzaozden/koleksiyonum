import { request } from './client.js'
export const readNotifications=(op,data={},signal)=>request('/api/collection/notifications/'+op+'?'+new URLSearchParams(data),signal)
export const markNotificationRead=id=>request('/api/collection/notifications/read',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})})
export function notificationText(entry){
 const who=entry.username?'@'+entry.username:'Bir kişi'
 const title=entry.title||'İçeriğin'
 if(entry.kind==='friend_request')return `${who} sana arkadaşlık isteği gönderdi.`
 if(entry.kind==='friend')return `${who} ile arkadaş oldunuz.`
 if(entry.kind==='comment')return `${who}, “${title}” içeriğine yorum yaptı.`
 if(entry.kind==='reply')return `${who}, “${title}” içeriğindeki yorumuna yanıt verdi.`
 if(entry.kind==='comment_reaction')return `Bir kişi, “${title}” içeriğindeki yorumunu ${entry.reaction===1?'beğendi':'beğenmedi'}.`
 return `Bir kişi, “${title}” içeriğini ${entry.reaction===1?'beğendi':'beğenmedi'}.`
}
