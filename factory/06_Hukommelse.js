const {read,code,start,finish,link}=require('./graph')
const db=read('memory.js')+'\n'
const init=code('Klargør Neo4j',240,80,db+`
if(!$env.MEMORY_AUTH) throw Error('Neo4j er ikke konfigureret')
await query('CREATE CONSTRAINT task_number IF NOT EXISTS FOR (t:Task) REQUIRE t.number IS UNIQUE')
await query('CREATE CONSTRAINT file_path IF NOT EXISTS FOR (f:File) REQUIRE f.path IS UNIQUE')
await query("CREATE VECTOR INDEX quiz_tasks IF NOT EXISTS FOR (t:Task) ON (t.embedding) OPTIONS {indexConfig:{\`vector.dimensions\`:384,\`vector.similarity_function\`:'cosine'}}")
return [{json:{known:await query('MATCH (t:Task) RETURN {number:t.number,stamp:t.stamp}')}}]`,
'Opret unikke nøgler og et vektorindeks. Hent kun numre og tidsstempler.')
const pick=code('Find afsluttede opgaver',500,80,`
const known=new Map($json.known.map(t=>[t.number,t.stamp]))
const tasks=(await issues('all')).filter(i=>state(i)==='Done' && known.get(i.number)!==i.updated_at)
if(!tasks.length) return []
const prs=await api('pulls?state=all&per_page=100')
const out=[]
for(const i of tasks.slice(0,10)){
  const pr=prs.find(p=>p.head.ref==='issue-'+i.number && p.head.repo?.full_name===p.base.repo.full_name && p.base.ref==='main')
  const thread=(await comments(i)).filter(c=>c.author_association==='OWNER')
  const files=pr?await api('pulls/'+pr.number+'/files?per_page=100'):[]
  const questions=[],feedback=[],reasons=[]
  for(const c of thread){
    if(c.body.startsWith(marker+'question')) questions.push(c.body.split('-->').slice(1).join('-->').trim())
    if(c.body.startsWith(marker+'spec')){
      const section=c.body.split('### Spørgsmål')[1]||''
      questions.push(...section.split('\\n').filter(l=>l.startsWith('- ')).map(l=>l.slice(2)))
    }
    if(human(c)){
      if(/^Afvist:/i.test(c.body)) reasons.push(c.body.slice(7).trim())
      else feedback.push(c.body.slice(0,500))
    }
  }
  out.push({json:{number:i.number,title:i.title,description:i.body||'',stamp:i.updated_at,
    pr:pr?.number||null,outcome:pr?.merged_at?'merged':'closed',
    questions:[...new Set(questions)],feedback,reasons,files:files.map(f=>f.filename)}})
}
return out`,'Læs ejerens Done-issues, spørgsmål og feedback samt filnavne fra tilhørende PR. Afvist: markerer en begrundelse.',true)
const save=code('Gem opgaver og filrelationer',780,80,db+`
const out=[]
for(const {json:t} of $input.all()){
  const vector=await embed(t.title+' '+t.description)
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
link(pick,save)
finish()
