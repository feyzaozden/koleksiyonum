import { request } from './client.js'
import { t } from '../i18n/index.js'
import { letterTitle } from '../utils/letterText.js'
export const readNotifications=(op,data={},signal)=>request('/api/collection/notifications/'+op+'?'+new URLSearchParams(data),signal)
export const markNotificationRead=id=>request('/api/collection/notifications/read',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})})
export const markAllNotificationsRead=()=>request('/api/collection/notifications/read_all',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
export function notificationText(entry){
 if(entry.kind==='letter')return letterTitle(entry.period)+'.'
 if(entry.kind==='report')return t('“{title}” içeriğindeki bir yorum şikâyet edildi.', { title: entry.title })
 if(entry.kind==='year_summary')return t('{year} özetin hazır: yılın ajandası seni bekliyor.', { year: entry.summary_year })
 const who=entry.username?'@'+entry.username:t('Bir kişi')
 const title=entry.title||t('İçeriğin')
 if(entry.kind==='friend_request')return t('{who} sana arkadaşlık isteği gönderdi.', { who })
 if(entry.kind==='friend')return t('{who} ile arkadaş oldunuz.', { who })
 if(entry.kind==='comment')return t('{who}, “{title}” içeriğine yorum yaptı.', { who, title })
 if(entry.kind==='reply')return t('{who}, “{title}” içeriğindeki yorumuna yanıt verdi.', { who, title })
 if(entry.kind==='comment_reaction')return t(entry.reaction===1?'Bir kişi, “{title}” içeriğindeki yorumunu beğendi.':'Bir kişi, “{title}” içeriğindeki yorumunu beğenmedi.', { title })
 return t(entry.reaction===1?'Bir kişi, “{title}” içeriğini beğendi.':'Bir kişi, “{title}” içeriğini beğenmedi.', { title })
}
