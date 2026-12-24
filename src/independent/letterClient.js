import { request } from './client.js'
export const readLetter=(op,data={},signal)=>request('/api/collection/letters/'+op+'?'+new URLSearchParams(data),signal)
export async function writeLetter(op,data){
 const result=await request('/api/collection/letters/'+op,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 // Zil sayacı yeniden sayılsın: mektup açılınca bildirimi de okunmuş olur.
 window.dispatchEvent(new Event('independent-content-changed'))
 return result
}
