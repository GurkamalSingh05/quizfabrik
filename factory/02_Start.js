if((await call({op:'result'})).id) return output('Optaget')
const open=await issues()
if(open.some(i=>state(i)==='Building')) return output('Kontrollér igangværende opgave')
for(const i of open.reverse()){
  if(state(i)!=='Approved') continue
  const thread=await comments(i)
  const spec=thread.findLast(c=>c.body.startsWith(marker+'spec')&&c.author_association==='OWNER')
  if(!spec) continue
  const answers=thread.filter(c=>c.id>spec.id&&(human(c)||c.body.startsWith(marker+'question')))
  await move(i,'Building')
  try{
    await call({op:'start',number:i.number,spec:[i.title,i.body,spec.body,...answers.map(c=>c.body)].join('\n')})
  }catch(e){
    if((await call({op:'result'})).number!==i.number) await move({...i,labels:[{name:'Building'}]},'Stuck')
    throw e
  }
  return output('Startet #'+i.number)
}
return output('Kø tom')
