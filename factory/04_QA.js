const prs=await api('pulls?state=all&per_page=100&sort=updated')
for(const i of await issues('all')){
  const s=state(i)
  if(!states.includes(s)||s==='Done') continue
  const pr=prs.find(p=>p.head.ref==='issue-'+i.number&&p.head.repo?.full_name===p.base.repo.full_name)
  if(i.state==='closed'||pr?.merged_at) await move(i,'Done')
  else if(pr?.state==='open'&&s==='Building'&&!(await call({op:'result'})).id) await move(i,'Your QA')
}
return output('QA kontrolleret')
