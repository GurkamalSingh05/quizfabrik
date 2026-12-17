const {read,node,decision,code,start,finish,link}=require('./graph')
const db=read('memory.js').split('const embed=')[0]
const init=code('Klargør Neo4j',240,80,db+`
if(!$env.MEMORY_AUTH) throw Error('Neo4j er ikke konfigureret')
await query('CREATE CONSTRAINT task_number IF NOT EXISTS FOR (t:Task) REQUIRE t.number IS UNIQUE')
await query('CREATE CONSTRAINT file_path IF NOT EXISTS FOR (f:File) REQUIRE f.path IS UNIQUE')
await query("CREATE VECTOR INDEX quiz_tasks IF NOT EXISTS FOR (t:Task) ON (t.embedding) OPTIONS {indexConfig:{\`vector.dimensions\`:384,\`vector.similarity_function\`:'cosine'}}")
return [{json:{known:await query('MATCH (t:Task) RETURN {number:t.number,stamp:t.stamp}')}}]`,
'Opret unikke nøgler og et vektorindeks. Hent kun numre og tidsstempler.')
const pick=code('Find ændrede Done-opgaver',480,80,`
const known=new Map($json.known.map(t=>[t.number,t.stamp]))
const tasks=(await issues('all')).filter(i=>state(i)==='Done' && known.get(i.number)!==i.updated_at)
return [{json:{tasks:tasks.slice(0,10),changed:tasks.length>0}}]`,'Sammenlign ejerens Done-issues med tidsstemplerne i Neo4j. Tag højst ti pr. kørsel.',true)
const changed=decision('Noget nyt?',720,80,'changed','Ja ved nye eller ændrede opgaver. Ellers er hukommelsen ajour.')
const idle=node('Allerede ajour','noOp',1,955,240,{},'Ingen nye data. Spring Ollama og lagring over.')
const details=code('Hent filer og kommentarer',955,-50,`
const {tasks}=$json
const prs=await api('pulls?state=all&per_page=100')
const out=[]
for(const i of tasks){
  const pr=prs.find(p=>p.head.ref==='issue-'+i.number && p.head.repo?.full_name===p.base.repo.full_name && p.base.ref==='main')
  const thread=(await comments(i)).filter(c=>c.author_association==='OWNER')
  const files=pr?await api('pulls/'+pr.number+'/files?per_page=100'):[]
  out.push({json:{i,prNumber:pr?.number||null,outcome:pr?.merged_at?'merged':'closed',
    thread,files:files.map(f=>f.filename)}})
}
return out`,'Hent ejerens kommentarer og filnavne fra den tilhørende pull request.',true)
const prepare=code('Saml spørgsmål og feedback',1190,-50,`
const marker='<!-- quizfabrik:'
return $input.all().map(({json:{i,prNumber,outcome,thread,files}})=>{
  const questions=[],feedback=[],reasons=[]
  for(const c of thread){
    if(c.body.startsWith(marker+'question')) questions.push(c.body.split('-->').slice(1).join('-->').trim())
    if(c.body.startsWith(marker+'spec')){
      const section=c.body.split('### Spørgsmål')[1]||''
      questions.push(...section.split('\\n').filter(l=>l.startsWith('- ')).map(l=>l.slice(2)))
    }
    if(!c.body.startsWith(marker)){
      if(/^Afvist:/i.test(c.body)) reasons.push(c.body.slice(7).trim())
      else feedback.push(c.body.slice(0,500))
    }
  }
  return {json:{number:i.number,title:i.title,description:i.body||'',stamp:i.updated_at,
    pr:prNumber,outcome,questions:[...new Set(questions)],feedback,reasons,files}}
})`,'Saml én post pr. opgave. Afvist: markerer en afvisningsgrund.')
const vectorize=node('Lav embedding med Ollama','httpRequest',4.2,1425,-50,{
  method:'POST',url:'http://host.docker.internal:11434/api/embed',
  sendBody:true,specifyBody:'json',
  jsonBody:"={{ { model: 'all-minilm:22m', input: ($json.title + ' ' + $json.description).slice(0,900), keep_alive: '1m' } }}",
  options:{timeout:30000}
},'Omdan titel og beskrivelse til 384 tal, så 01 kan finde lignende opgaver.')
const save=code('Gem i Neo4j',1660,-50,db+`
const out=[]
for(const [index,item] of $input.all().entries()){
  const t=$('Saml spørgsmål og feedback').itemMatching(index).json
  const vector=item.json.embeddings?.[0]
  if(!Array.isArray(vector)||vector.length!==384||!vector.every(Number.isFinite)) throw Error('Ugyldig vektor')
  const statement=[
    'MERGE (t:Task {number:$number}) SET t.title=$title,t.description=$description,t.stamp=$stamp,',
    't.pr=$pr,t.outcome=$outcome,t.questions=$questions,t.feedback=$feedback,t.reasons=$reasons,t.embedding=$vector',
    'WITH t OPTIONAL MATCH (t)-[r:CHANGED]->(:File) DELETE r',
    'WITH DISTINCT t FOREACH (path IN $files | MERGE (f:File {path:path}) MERGE (t)-[:CHANGED]->(f))',
    'RETURN t.number'
  ].join(' ')
  await query(statement,{...t,vector})
  out.push({json:{number:t.number,files:t.files}})
}
return out`,'Gem på ny ved ændringer. Ingen patch, tokens eller rå agentlogs i grafen.')
start(init)
link(init,pick)
link(pick,changed)
link(changed,details)
link(changed,idle,1)
link(details,prepare)
link(prepare,vectorize)
link(vectorize,save)
finish()
