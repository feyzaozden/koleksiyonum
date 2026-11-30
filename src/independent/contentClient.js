import { request } from './client'
export const readContent=(op,data={},signal)=>request('/api/collection/content/'+op+'?'+new URLSearchParams(data),signal)
export async function writeContent(op,data){
 const result=await request('/api/collection/content/'+op,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 window.dispatchEvent(new Event('independent-content-changed'))
 return result
}
