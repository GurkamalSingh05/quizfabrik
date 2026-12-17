const input=$('Sæt Refining').first().json
const issue=input.issue
try{
  const vector=$json.embeddings?.[0]
  if(!Array.isArray(vector)||vector.length!==384||!vector.every(Number.isFinite)) throw Error('Ugyldig vektor')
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
  return [{json:{...input,candidates}}]
}catch(error){
  return [{json:{...input,history:[],memoryStatus:'Opslag fejlede – fortsætter uden historik'}}]
}
