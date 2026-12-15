const {issue,answers}=$json
if(!$env.MEMORY_AUTH) return [{json:{...$json,history:[],memoryStatus:'Slået fra'}}]
try{
  const vector=await embed([issue.title,issue.body,...answers].join(' '))
  const candidates=await query([
    "CALL db.index.vector.queryNodes('quiz_tasks',6,$vector) YIELD node AS t,score",
    'WHERE t.number<>$number AND score>=0.60',
    'OPTIONAL MATCH (t)-[:CHANGED]->(f:File)',
    'OPTIONAL MATCH (f)<-[:CHANGED]-(related:Task) WHERE related<>t',
    'WITH t,score,collect(DISTINCT f.path)[..5] AS paths,collect(DISTINCT related.number)[..4] AS links',
    'RETURN {number:t.number,title:left(t.title,140),outcome:t.outcome,files:paths,',
    'related:links,question:left(last(t.questions),180),',
    'feedback:left(last(t.feedback),200),reason:left(last(t.reasons),180),score:round(score,3)} AS hit',
    'ORDER BY hit.score DESC LIMIT 6'
  ].join(' '),{vector,number:issue.number})
  // Prefer shared topic words when the small embedding model ranks Danish titles closely.
  const words=s=>new Set(s.toLowerCase().match(/[a-zæøå]{4,}/g)||[])
  const terms=words(issue.title+' '+issue.body)
  const rank=t=>t.score+0.08*[...words(t.title)].filter(w=>terms.has(w)).length
  const history=candidates.sort((a,b)=>rank(b)-rank(a)).slice(0,3)
  return [{json:{...$json,history,memoryStatus:'OK'}}]
}catch(error){
  return [{json:{...$json,history:[],memoryStatus:'Opslag fejlede – fortsætter uden historik'}}]
}
