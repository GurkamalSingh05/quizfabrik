const call = body => this.helpers.httpRequest({
  method:'POST', url:'http://host.docker.internal:8765/',
  headers:{Authorization:'Bearer '+$env.FACTORY_KEY},body,json:true,timeout:110000
})
const api = (path,body,method=body?'POST':'GET') => call({op:'github',method,path,body})
const states=['Ideas','Refining','Ready for approval','Approved','Building','Waiting for you','Stuck','Your QA','Done']
const names=i=>i.labels.map(l=>l.name)
const state=i=>names(i).filter(x=>states.includes(x)).join(',')
const path=i=>'issues/'+i.number
const comments=i=>api(path(i)+'/comments?per_page=100')
const post=(i,body)=>api(path(i)+'/comments',{body})
const move=async(i,label)=>{
  const fresh=await api(path(i))
  if(state(fresh)!==state(i)||fresh.state!==i.state) throw Error('Issue ændret')
  await api(path(i)+'/labels',{labels:[...names(fresh).filter(x=>!states.includes(x)),label]},'PUT')
}
const issues=async(filter='open')=>(await api('issues?state='+filter+'&per_page=100&sort=updated')).filter(i=>!i.pull_request&&i.author_association==='OWNER')
const marker='<!-- quizfabrik:'
const human=c=>c.author_association==='OWNER'&&!c.body.startsWith(marker)
const output=message=>[{json:{message}}]
