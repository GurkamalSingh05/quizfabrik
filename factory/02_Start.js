const {code,decision,link,start,finish}=require('./graph')
const runner=code('Tjek runner',240,80,`
const job=await call({op:'result'})
return [{json:{free:!job.id}}]`, 'Et resultat skal kvitteres før næste job.',true)
const free=decision('Runner ledig?',480,80,'free','Ved false venter vi til næste minut.')
const queue=code('Hent godkendte opgaver',720,0,`
const open=await issues()
if(open.some(i=>state(i)==='Building')) return []
return open.reverse().filter(i=>state(i)==='Approved').map(issue=>({json:issue}))`,
'Kun ejerens Approved-issues. Stop hvis en opgave allerede bygges.',true)
const spec=code('Vælg én specifikation',960,0,`
for(const item of $input.all()){
  const issue=item.json
  const thread=await comments(issue)
  const spec=thread.findLast(c=>c.body.startsWith(marker+'spec')&&c.author_association==='OWNER')
  if(!spec) continue
  const answers=thread.filter(c=>c.id>spec.id&&c.author_association==='OWNER'&&(human(c)||c.body.startsWith(marker+'question')))
  const task=[issue.title,issue.body,spec.body,...answers.map(c=>c.body)].join('\\n')
  return [{json:{issue,task}}]
}
return []`,'Brug seneste forslag, efterfølgende spørgsmål og svar.',true)
const mark=code('Sæt Building',1200,0,`
await move($json.issue,'Building')
return [{json:$json}]`,'Kontrollér status igen. Kun en godkendt opgave går videre.',true)
const send=code('Start Codex via runner',1440,0,`
const {issue,task}=$json
let started=true
try{
  await call({op:'start',number:issue.number,spec:task})
}catch(error){
  // En mistet HTTP-kvittering betyder ikke nødvendigvis at starten fejlede.
  started=(await call({op:'result'})).number===issue.number
}
return [{json:{issue,started}}]`,'Runneren arbejder i baggrunden. Kontrollér tvivlsom start før fejlmarkering.',true)
const check=decision('Job startet?',1680,0,'started','Ved succes overtager Resultat næste kontrol.')
const ok=code('Afvent resultat',1920,-120,`return [{json:{number:$json.issue.number,status:'Building'}}]`,'Ingen ventende HTTP-forbindelse.')
const fail=code('Sæt Stuck',1920,120,`
await move({...$json.issue,labels:[{name:'Building'}]},'Stuck')
return output('Start mislykkedes')`,'Ejeren kan prøve igen med Approved.',true)
start(runner)
link(runner,free)
link(free,queue)
link(queue,spec)
link(spec,mark)
link(mark,send)
link(send,check)
link(check,ok)
link(check,fail,1)
finish()
