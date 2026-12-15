const {code,decision,link,start,finish}=require('./graph')
const pulls=code('Hent pull requests',240,80,`
const prs=await api('pulls?state=all&per_page=100&sort=updated')
return [{json:{branches:prs.filter(p=>p.head.repo?.full_name===p.base.repo.full_name)
  .map(p=>({ref:p.head.ref,open:p.state==='open',merged:Boolean(p.merged_at)}))}}]`,
'Brug kun branches fra samme repository.',true)
const pair=code('Match issues med branches',500,80,`
const {branches}=$json
const items=[]
for(const issue of await issues('all')){
  const label=state(issue)
  if(!states.includes(label)||label==='Done') continue
  const branch=branches.find(p=>p.ref==='issue-'+issue.number)
  const finished=issue.state==='closed'||Boolean(branch?.merged)
  if(finished || (branch?.open && label==='Building')) items.push({json:{issue,finished}})
}
return items`,'Match issue-N med nummer N. Ignorer afsluttede og irrelevante opgaver.',true)
const finished=decision('Merget eller lukket?',760,80,'finished','Et lukket issue eller en merget PR afslutter opgaven.')
const done=code('Sæt Done',1020,-80,`
for(const item of $input.all()) await move(item.json.issue,'Done')
return output('Afsluttet: '+$input.all().length)`,'Bevar øvrige labels på alle afsluttede issues.',true)
const runner=code('Tjek aktive jobs',1020,220,`
const free=!(await call({op:'result'})).id
return $input.all().map(item=>({json:{issue:item.json.issue,free}}))`,
'Undgå at flytte en opgave før Resultat har behandlet jobbet.',true)
const free=decision('Runner ledig?',1260,220,'free','En åben PR kan sendes til review, når runneren er ledig.')
const qa=code('Sæt Your QA',1500,140,`
for(const item of $input.all()) await move(item.json.issue,'Your QA')
return output('Klar til review: '+$input.all().length)`,'Ejeren træffer beslutningen om merge.',true)
start(pulls)
link(pulls,pair)
link(pair,finished)
link(finished,done)
link(finished,runner,1)
link(runner,free)
link(free,qa)
finish()
