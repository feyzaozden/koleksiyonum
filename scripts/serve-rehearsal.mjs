import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {createApp} from '../backend/src/app.js'
const {Pool}=createRequire(new URL('../backend/package.json',import.meta.url))('pg')
const config=JSON.parse(await readFile(process.argv[2],'utf8'))
if(config.host!=='127.0.0.1'||config.database!=='collection_rehearsal'||config.user!=='collection_app')throw Error('Only local rehearsal database allowed')
const pool=new Pool({...config,max:5}),origin='http://localhost:4319'
const app=createApp(pool,{origin,allowLocalRegistration:false,localRehearsal:true})
app.listen(4319,'127.0.0.1',()=>console.log(origin+'/collection-app'))
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close(async()=>{await pool.end();process.exit()}))
