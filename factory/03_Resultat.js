const {code,decision,link,start,finish}=require('./graph')
const poll=code('Hent runnerens svar',240,80,`
const job=await call({op:'result'})
return [{json:{job,finished:Boolean(job.id && job.status!=='running')}}]`,'Hent kun den aktuelle kørsel.',true)
const finished=decision('Resultat klar?',480,80,'finished','Vent til næste minut hvis jobbet kører eller køen er tom.')
const load=code('Kontrollér issue',720,0,`
const {job}=$json
const issue=await api('issues/'+job.number)
return [{json:{job,issue,building:issue.state==='open'&&state(issue)==='Building',
  done:job.status==='done',question:job.status==='question'}}]`,'Lad lukkede eller manuelt flyttede opgaver være.',true)
const building=decision('Stadig Building?',960,0,'building','En allerede behandlet opgave mangler kun kvittering.')
const done=decision('Kode klar?',1200,-160,'done','Kun done skal give en pull request.')
const pr=code('Opret eller opdatér PR',1440,-320,`
const {job,issue}= $json
const branch='issue-'+issue.number
const prs=await api('pulls?state=open&per_page=100')
const warning=job.flagged?'⚠️ Flagged – gennemgå ændringer i eksisterende tests eller .github/ før merge.\\n\\n':''
const verification=job.verified?'Runneren bekræfter '+job.verified+' beståede tests.':'Ingen uafhængig testbekræftelse.'
const body=warning+verification+'\\n\\nCloses #'+issue.number+'\\n\\n### Codex rapporterer\\n'+job.message+'\\n\\nKør selv test før merge.'
const existing=prs.find(p=>p.head.ref===branch&&p.head.repo?.full_name===p.base.repo.full_name)
if(existing) await post(existing,marker+'update -->\\n'+body)
const target=existing||await api('pulls',{head:branch,base:'main',title:issue.title,body,draft:true})
if(job.flagged) await api('issues/'+target.number+'/labels',{labels:['Flagged']})
return [{json:$json}]`,'Opret en kladde eller tilføj en kommentar på den eksisterende PR.',true)
const message=code('Skriv spørgsmål eller fejl',1440,0,`
const {job,issue}=$json
const tag=marker+job.status+' '+job.id+' -->'
if(!(await comments(issue)).some(c=>c.body.startsWith(tag))) await post(issue,tag+'\\n'+job.message)
return [{json:$json}]`,'Job-id forebygger gentagne kommentarer.',true)
const question=decision('Har agenten et spørgsmål?',1680,0,'question','Ellers håndteres resultatet som fejl.')
function status(label,y){
 return code('Sæt '+label,1920,y,`await move($json.issue,'${label}')
return [{json:$json}]`,'Skift status før kvittering.',true)
}
const qa=status('Your QA',-320), wait=status('Waiting for you',-100), stuck=status('Stuck',120)
const ack=code('Kvittér til runner',2200,320,`
const {job}=$json
await call({op:'ack',id:job.id})
return output(job.status)`,'Gem historik og frigør køen. Ved fejl før dette trin beholdes resultatet.',true)
start(poll)
link(poll,finished)
link(finished,load)
link(load,building)
link(building,done)
link(building,ack,1)
link(done,pr)
link(done,message,1)
link(pr,qa)
link(message,question)
link(question,wait)
link(question,stuck,1)
for(const route of [qa,wait,stuck]) link(route,ack)
finish()
