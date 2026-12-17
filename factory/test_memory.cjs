const assert=require('node:assert/strict')
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
const write=require('../workflows/06_Hukommelse.json')
const read=require('../workflows/01_Refinement.json')
const issue={number:7,title:'Robot',body:'Skift farve',updated_at:'T',labels:[{name:'Done'}],author_association:'OWNER'}
const vector=Array(384).fill(0.1)
const owner=body=>({body,author_association:'OWNER'})
const data={
 'issues?':[issue,{...issue,number:8,labels:[{name:'Building'}]}],
 'pulls?':[{number:9,head:{ref:'issue-7',repo:{full_name:'x'}},base:{ref:'main',repo:{full_name:'x'}},merged_at:'T'}],
 'issues/7/comments?':[owner('<!-- quizfabrik:question id -->\nHvilken farve?'),owner('Afvist: Forkert farve'),owner('Blå'),{body:'Ukendt'}],
 'pulls/9/files?':[{filename:'quiz/style.css'}]
}
let saved
async function httpRequest({url,body}){
 if(url.includes('8765')){
   assert.equal(body.method,'GET')
   return data[body.path.split('?')[0]+'?']
 }
 if(url.includes('11434')) return {embeddings:[vector]}
 const {statement,parameters}=body.statements[0]
 if(statement.includes('MERGE (t:Task'))saved=parameters
 const hit={number:7,title:issue.title,files:saved.files}
 return {errors:[],results:[{data:[{row:[hit]}]}]}
}
async function run(flow,name,json,request=httpRequest,source=[]){
 const node=flow.nodes.find(n=>n.name===name)
 const fn=new AsyncFunction('$env','$json','$input','$',node.parameters.jsCode)
 return fn.call({helpers:{httpRequest:request}},{MEMORY_AUTH:'mock'},json,{all:()=>[{json}]},()=>({itemMatching:i=>source[i],first:()=>source[0]}))
}
async function test(){
 const pick='Find ændrede Done-opgaver'
 const items=await run(write,pick,{known:[]})
 assert.equal(items[0].json.changed,true)
 assert.equal(items[0].json.tasks.length,1)
 const [details]=await run(write,'Hent filer og kommentarer',items[0].json)
 const prepared=await run(write,'Saml spørgsmål og feedback',details.json)
 const save=json=>run(write,'Gem i Neo4j',json,httpRequest,prepared)
 await assert.rejects(save({embeddings:[[1]]}),/Ugyldig vektor/)
 assert.equal(saved,undefined)
 await save({embeddings:[vector]})
 assert.equal(saved.number,7)
 assert.deepEqual(saved.vector,vector)
 assert.equal(saved.pr,9)
 assert.equal(saved.outcome,'merged')
 assert.deepEqual(saved.questions,['Hvilken farve?'])
 assert.deepEqual(saved.reasons,['Forkert farve'])
 assert.deepEqual(saved.feedback,['Blå'])
 assert.deepEqual(saved.files,['quiz/style.css'])
 assert.deepEqual(await run(write,pick,{known:[{number:7,stamp:'T'}]}),[{json:{tasks:[],changed:false}}])
 const [changed]=await run(write,pick,{known:[{number:7,stamp:'old'}]})
 assert.equal(changed.json.changed,true)
 assert.equal(write.connections['Noget nyt?'].main[1][0].node,'Allerede ajour')
 const input={issue:{...issue,number:42},answers:[]}
 const recall='Find lignende opgaver'
 const rank='Vælg op til tre opgaver'
 const lookup=async (data,request=httpRequest)=>{
   const [hits]=await run(read,recall,data,request,[{json:input}])
   return (await run(read,rank,hits.json))[0]
 }
 const result=await lookup({embeddings:[vector]})
 assert.equal(result.json.memoryStatus,'OK')
 const [sorted]=await run(read,rank,{...input,candidates:[0.85,0.84,0.83,0.82].map((score,i)=>({title:i===3?'Robot':'Quiz',score}))})
 assert.equal(sorted.json.history.length,3)
 assert.equal(sorted.json.history[0].title,'Robot')
 const [out]=await run(read,'Prompt og skabelon',result.json)
 assert.equal(JSON.parse(out.json.prompt).historik[0].number,7)
 const offline=await lookup({embeddings:[vector]},()=>{throw Error('offline')})
 for(const data of [{error:'offline'},{embeddings:[[1]]}]){
   const fallback=await lookup(data)
   assert.deepEqual(fallback.json.history,[])
   const [prompt]=await run(read,'Prompt og skabelon',fallback.json)
   assert.deepEqual(JSON.parse(prompt.json.prompt),{titel:issue.title,ide:issue.body,svar:[]})
 }
 assert.deepEqual(offline.json.history,[])
 console.log('OK: Done, questions, rejection, files, repeated sync, prompt, offline')
}
test().catch(e=>{console.error(e);process.exitCode=1})
