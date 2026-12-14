// Build the n8n graph from the two standard triggers supplied by generate.py.
const fs = require('node:fs')
const { createHash } = require('node:crypto')
const flow = JSON.parse(fs.readFileSync(0,'utf8'))
flow.nodes.length = 2
flow.connections = {}
const read = file => fs.readFileSync(__dirname+'/'+file,'utf8').trim()
const common = read('common.js')
const id = name => createHash('sha256').update('Quiz01/'+name).digest('hex')
  .slice(0,32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5')
function node(name,kind,version,x,y,parameters,notes){
  flow.nodes.push({id:id(name),name,type:'n8n-nodes-base.'+kind,typeVersion:version,
    position:[x,y],parameters,notes})
  return name
}
function code(name,x,y,jsCode,notes,bridge=false){
  return node(name,'code',2,x,y,{jsCode:(bridge?common+'\n\n':'')+jsCode},notes)
}
function decision(name,x,y,field,notes){
  return node(name,'if',2.2,x,y,{conditions:{
    options:{caseSensitive:true,leftValue:'',typeValidation:'strict',version:2},
    conditions:[{id:id(field),leftValue:'={{ $json.'+field+' }}',rightValue:'',
      operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'},options:{}},notes)
}
function link(from,to,port=0){
  const outputs=(flow.connections[from]??={main:[]}).main
  outputs[port]=[{node:to,type:'main',index:0}]
}
const load=code('Hent åbne issues',240,80,`return (await issues()).map(issue=>({json:issue}))`,
  'Henter ejerens åbne GitHub-issues via runneren. Ingen issues stopper denne kørsel.',true)
const choose=code('Find idé eller ejersvar',480,80,`
for (const item of $input.all()) {
  const issue=item.json
  const label=state(issue)
  if (!['Ideas','Refining','Ready for approval','Waiting for you'].includes(label)) continue
  const thread=await comments(issue)
  const last=thread.at(-1)
  const resume=label==='Waiting for you'
  if (resume || label==='Ready for approval') {
    if (!last || !human(last)) continue
    if (resume && !thread.some(c=>c.author_association==='OWNER' && c.body.startsWith(marker+'question'))) continue
  }
  const saved=label==='Refining' && last?.author_association==='OWNER' && last.body.startsWith(marker+'spec')
  return [{json:{issue,resume,saved:Boolean(saved),answers:thread.filter(human).map(c=>c.body)}}]
}
return []`, 'Vælg højst én opgave. Ignorer egne maskinkommentarer og andre brugere.',true)
const route=decision('Svar til coding-agent?',720,80,'resume','Kun et ejersvar i Waiting for you genstarter en tidligere godkendt opgave.')
const resume=code('Tilbage til Approved',980,-160,`await move($json.issue,'Approved')
return output('Genoptager #'+$json.issue.number)`,'Genoptag arbejdet med ejerens svar. Nye forslag kræver manuel godkendelse.',true)
const mark=code('Sæt Refining',980,180,`const {issue,answers,saved}=$json
if(state(issue)!=='Refining') await move(issue,'Refining')
return [{json:{issue:{...issue,labels:[{name:'Refining'}]},answers,saved}}]`,
  'Kontrollér status igen før ændring. Andre labels bevares på GitHub.',true)
const saved=decision('Forslag allerede gemt?',1220,180,'saved','Ved afbrudt kørsel kan kommentaren allerede være gemt. Undgå dubletter.')
const prompt=code('Prompt og skabelon',1220,460,`const system=[${read('prompt.txt').split('\n').map(line=>JSON.stringify(line)).join(',\n  ')}].join('\\n')
const {issue,answers}=$json
const text={type:'string',minLength:1}
const list={type:'array',items:text}
const properties={maal:text,formaal:text,kriterier:{...list,minItems:2,maxItems:4},spoergsmaal:list}
return [{json:{
  model:'qwen3:4b',think:false,stream:false,system,
  prompt:JSON.stringify({titel:issue.title,ide:issue.body,svar:answers}),
  options:{temperature:0.1,num_predict:650},
  format:{type:'object',properties,required:Object.keys(properties)}
}}]`, 'Systemprompten er fast. Titel, idé og ejerens svar er data. JSON Schema beskriver svaret.')
const model=node('Spørg Qwen3 via Ollama','httpRequest',4.2,1470,460,{
  method:'POST',url:'http://host.docker.internal:11434/api/generate',sendBody:true,
  specifyBody:'json',jsonBody:'={{ $json }}',options:{timeout:120000}
},'Send kun prompt, opgavedata og skema til den lokale model.')
const format=code('Kontrollér AI-svar',1720,460,`const a=JSON.parse($json.response)
const text=x=>typeof x==='string' && x.trim().length>0
const list=x=>Array.isArray(x) && x.every(text)
if(!text(a.maal)||!text(a.formaal)||!list(a.kriterier)||a.kriterier.length<2||
   a.kriterier.length>4||!list(a.spoergsmaal)) throw Error('Ugyldig specifikation')
const {issue}=$('Sæt Refining').first().json
const bullets=xs=>xs.map(x=>'- '+x).join('\\n')||'Ingen'
const body=['<!-- quizfabrik:spec -->','## Forslag',a.maal,'','**Formål** '+a.formaal,
  '','**Ramme fra det oprindelige issue** '+(issue.body||issue.title),
  '','### Acceptkriterier',bullets(a.kriterier),'','### Spørgsmål',bullets(a.spoergsmaal)].join('\\n')
return [{json:{issue,body}}]`, 'Tjek format og antal kriterier. Ejeren vurderer indholdet.')
const comment=code('Skriv forslag på GitHub',1970,460,`const {issue,body}=$json
await post(issue,body)
return [{json:{issue}}]`,'Gem forslaget som kommentar på det oprindelige issue.',true)
const ready=code('Ready for approval',2220,160,`await move($json.issue,'Ready for approval')
return output('Forslag #'+$json.issue.number)`,'Nu skal ejeren læse, kommentere eller godkende.',true)
for(const trigger of flow.nodes.slice(0,2)) link(trigger.name,load)
link(load,choose)
link(choose,route)
link(route,resume)
link(route,mark,1)
link(mark,saved)
link(saved,ready)
link(saved,prompt,1)
link(prompt,model)
link(model,format)
link(format,comment)
link(comment,ready)
process.stdout.write(JSON.stringify(flow))
