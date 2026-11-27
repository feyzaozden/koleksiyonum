import { request } from './client.js'
import { orderCommentThreads } from '../utils/commentThreads.js'

export const readDiscussion=(op,data={},signal)=>request('/api/collection/discussions/'+op+'?'+new URLSearchParams(data),signal)
export const writeDiscussion=(op,data)=>request('/api/collection/discussions/'+op,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
// Preserve loaded entries after adding/replying; pagination may return the same row again.
export function mergeDiscussion(previous,incoming) {
  return orderCommentThreads([...new Map([...previous,...incoming].map(entry=>[entry.id,entry])).values()])
}
