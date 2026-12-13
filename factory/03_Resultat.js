const job=await call({op:'result'})
if(!job.id||job.status==='running') return output('Intet resultat')
const i=await api('issues/'+job.number)
if(i.state==='open'&&state(i)==='Building'){
  if(job.status==='done'){
    const branch='issue-'+i.number
    const prs=await api('pulls?state=open&per_page=100')
    const body='Closes #'+i.number+'\n\n### Codex rapporterer\n'+job.message+'\n\nKør selv test før merge.'
    const existing=prs.find(p=>p.head.ref===branch&&p.head.repo?.full_name===p.base.repo.full_name)
    if(existing) await post(existing,marker+'update -->\n'+body)
    else await api('pulls',{head:branch,base:'main',title:i.title,body,draft:true})
    await move(i,'Your QA')
  }else{
    const tag=marker+job.status+' '+job.id+' -->'
    if(!(await comments(i)).some(c=>c.body.startsWith(tag))) await post(i,tag+'\n'+job.message)
    await move(i,job.status==='question'?'Waiting for you':'Stuck')
  }
}
await call({op:'ack',id:job.id})
return output(job.status)
