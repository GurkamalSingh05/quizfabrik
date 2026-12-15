const assert=require('node:assert/strict')
const fs=require('node:fs')
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
const flows=fs.readdirSync('workflows').sort().map(f=>JSON.parse(fs.readFileSync('workflows/'+f)))
async function execute(flow){
 let name='Manuel test', items=[{json:{}}]
 const results={}
 while(name && items.length){
   const node=flow.nodes.find(n=>n.name===name)
   const params=node.parameters
   let port=0
   switch(node.type.split('.').pop()){
     case 'manualTrigger': break
     case 'if': {
       const field=params.conditions.conditions[0].leftValue.match(/\$json\.(\w+)/)[1]
       port=items[0].json[field]===true?0:1
       break
     }
     case 'httpRequest':
       items=[{json:await httpRequest({url:params.url,body:items[0].json})}]
       break
     case 'code': {
       const fn=new AsyncFunction('$env','$json','$input','$',params.jsCode)
       items=await fn.call({helpers:{httpRequest}}, {},items[0].json,{all:()=>items},
         key=>({first:()=>results[key][0]}))
       break
     }
     default: throw Error(node.type)
   }
   results[name]=items
   name=flow.connections[name]?.main[port]?.[0]?.node
 }
}
const owner={author_association:'OWNER'}
const issue={...owner,number:1,title:'Vis ét spørgsmål',body:'Vis et spørgsmål med tre svarmuligheder.',state:'open',labels:[{name:'Ideas'}]}
const thread=[],prs=[]
let job={},invalid=false
async function httpRequest({body,url}){
 if(url.includes('11434')){
   if(invalid)return {response:'{}'}
   if(process.env.REAL_MODEL){
     const result=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',body:JSON.stringify(body)})
     return result.json()
   }
   return {response:JSON.stringify({maal:'Quiz',formaal:'Øvelse',graenser:'UI',kriterier:['Vis spørgsmål','Vis svar'],spoergsmaal:[]})}
 }
 const {op,path,method,body:data}=body
 if(op==='result')return job
 if(op==='start')return job={...body,id:1,status:'running'}
 if(op==='ack')return job={}
 if(path.startsWith('issues?'))return [structuredClone(issue)]
 if(path==='issues/1')return structuredClone(issue)
 if(path==='issues/42/labels'){prs[0].labels=data.labels;return data.labels}
 if(path.endsWith('/labels'))return issue.labels=data.labels.map(name=>({name}))
 if(path.includes('comments'))return data?thread.push({...owner,...data,id:thread.length+1}):thread
 if(path.startsWith('pulls')){
   if(data){prs.push(data);return {number:42}}
   const repo={full_name:'demo/quiz'}
   return prs.map(p=>({number:42,head:{ref:p.head,repo},base:{repo},state:p.state||'open',merged_at:p.merged_at}))
 }
 throw Error(method+path)
}
async function step(n,label){
 await execute(flows[n-1])
 assert.equal(issue.labels[0].name,label)
}
async function test(){
 await step(1,'Ready for approval')
 if(process.env.REAL_MODEL){console.log(thread[0].body);return}
 await step(1,'Ready for approval')
 issue.labels[0].name='Refining'
 await step(1,'Ready for approval')
 assert.equal(thread.length,1)
 thread.push({author_association:'NONE',body:'ændring',id:2})
 await step(1,'Ready for approval')
 thread.pop()
 await step(2,'Ready for approval')
 thread.push({...owner,body:'Tre svar',id:2})
 invalid=true
 await assert.rejects(execute(flows[0]),/Ugyldig specifikation/)
 assert.equal(thread.length,2)
 invalid=false
 await step(1,'Ready for approval')
 assert.equal(thread.length,3)
 issue.labels[0].name='Approved'
 await step(2,'Building')
 await step(2,'Building')
 job.status='question';job.message='Dansk?'
 await step(3,'Waiting for you')
 await step(1,'Waiting for you')
 thread.push({...owner,body:'Ja',id:5})
 await step(1,'Approved')
 await step(2,'Building')
 assert.match(job.spec,/Ja/)
 job.status='stuck';job.id=2;job.message='Fejl'
 await step(3,'Stuck')
 issue.labels[0].name='Approved'
 await step(2,'Building')
 job.status='done';job.message='OK';job.flagged=true;job.verified='13'
 await step(3,'Your QA')
 assert.equal(prs[0].head,'issue-1')
 assert.equal(prs[0].draft,true)
 assert.match(prs[0].body,/Flagged.*13 beståede/s)
 assert.deepEqual(prs[0].labels,['Flagged'])
 issue.labels[0].name='Building'
 job={id:3,number:1,status:'done',message:'Rettet',verified:'14',flagged:true}
 prs[0].labels=[]
 await step(3,'Your QA')
 assert.equal(prs.length,1)
 assert.deepEqual(prs[0].labels,['Flagged'])
 assert.match(thread.at(-1).body,/Flagged.*14 beståede/s)
 await step(3,'Your QA')
 issue.labels[0].name='Building'
 await step(4,'Your QA')
 prs[0].merged_at='2026-12-15'
 await step(4,'Done')
 issue.labels[0].name='Stuck'
 prs.length=0
 issue.state='closed'
 await step(4,'Done')
 console.log('OK: refinement, revision, approval, lock, question, retry, draft PR, close')
}
test().catch(e=>{console.error(e);process.exitCode=1})
