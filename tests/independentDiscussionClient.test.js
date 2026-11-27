import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeDiscussion } from '../src/independent/discussionClient.js'

test('new comments and late replies preserve earlier loaded comments and deduplicate later pages',()=>{
 const old=[{id:'1',parent_id:null,body:'first'},{id:'2',parent_id:null,body:'second'}]
 const withReply=mergeDiscussion(old,[{id:'3',parent_id:'1',body:'reply'}])
 assert.deepEqual(withReply.map(c=>c.id),['1','3','2'])
 const withNew=mergeDiscussion(withReply,[{id:'4',parent_id:null,body:'new'}])
 assert.deepEqual(withNew.map(c=>c.id),['1','3','2','4'])
 const paged=mergeDiscussion(withNew,[{id:'4',parent_id:null,body:'new'},{id:'5',parent_id:'2',body:'other reply'}])
 assert.deepEqual(paged.map(c=>c.id),['1','3','2','5','4'])
 assert.deepEqual(old.map(c=>c.id),['1','2'])
})
