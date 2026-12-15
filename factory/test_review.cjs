const assert=require('node:assert/strict')
const flow=require('../workflows/05_AI_review.json')
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
async function review(api,model,trigger='Manuel test'){
 const results={}
 let name=flow.connections[trigger].main[0][0].node, data={}
 while(name){
   const {parameters:p,type}=flow.nodes.find(n=>n.name===name)
   let port=0
   if(type.endsWith('.if'))port=data.preview?0:1
   else if(type.endsWith('.httpRequest'))data=await model(data)
   else{
     const run=new AsyncFunction('$execution','$env','$json','$',p.jsCode)
     const items=await run.call({helpers:{httpRequest:({body})=>api(body)}},{mode:trigger==='Manuel test'?'test':'production'},{},data,
       key=>({first:()=>({json:results[key]})}))
     if(!items.length)return
     data=items[0].json
   }
   results[name]=data
   name=flow.connections[name]?.main[port]?.[0]?.node
 }
 return data
}
async function preview(){
 const {execFileSync}=require('node:child_process')
 const api=({method,path})=>{
   assert.equal(method,'GET')
   assert.match(path,/^(pulls|issues)[/?]/)
   const result=JSON.parse(execFileSync('gh',['api','repos/GurkamalSingh05/quizfabrik/'+path],{encoding:'utf8'}))
   return path.startsWith('pulls?')?result.filter(p=>p.number===20):result
 }
 const result=await review(api,async body=>{
   const r=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',body:JSON.stringify(body)})
   assert.ok(r.ok)
   return r.json()
 })
 assert.equal(result?.pr,20)
 console.log(result.body)
}
async function test(){
 const repo={full_name:'owner/demo',owner:{login:'owner'}}
 const pr={number:21,head:{sha:'abc1234',ref:'issue-19',repo},base:{ref:'main',repo},
   user:{login:'owner'},body:'Closes #19\n',state:'open'}
 const issue={number:19,state:'open',labels:[{name:'Your QA'}],author_association:'OWNER'}
 const thread=[{id:1,body:'<!-- quizfabrik:spec --> ændr farven',author_association:'OWNER'}]
 const posted=[]
 const api=({method,path,body})=>{
   if(method==='POST'){
     assert.equal(path,'issues/21/comments')
     posted.push({...body,author_association:'OWNER'})
     return {}
   }
   if(path.startsWith('pulls?'))return [pr]
   if(path.startsWith('issues/19/comments'))return thread
   if(path.startsWith('issues/21/comments'))return posted
   if(path.startsWith('pulls/21/files'))return [{filename:'quiz/style.css',patch:'-red\n+blue'}]
   if(path==='issues/19')return issue
   if(path==='pulls/21')return pr
   throw Error(path)
 }
 const model=()=>({response:JSON.stringify({vurdering:'Opfyldt',begrundelse:'Ændret farve',kontrol:'Åbn quizzen'})})
 const schedule=(m=model)=>review(api,m,'Hvert minut')
 assert.match((await review(api,model)).body,/Opfyldt/)
 assert.equal(posted.length,0)
 await assert.rejects(schedule(()=>({response:'{}'})))
 await schedule(()=>{pr.head.sha='1234567';return model()})
 assert.equal(posted.length,0)
 await schedule()
 await schedule()
 assert.equal(posted.length,1)
 pr.head.sha='9999999'
 await schedule()
 assert.equal(posted.length,2)
 pr.head.repo={full_name:'fork/quiz'}
 pr.head.sha='8888888'
 await schedule()
 assert.equal(posted.length,2)
 console.log('OK: preview, validation, stale commit, deduplication, new SHA, fork')
}
(process.argv.includes('--preview20')?preview():test()).catch(e=>{console.error(e);process.exitCode=1})
