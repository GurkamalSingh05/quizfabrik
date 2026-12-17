const {issue,candidates,...rest}=$json
if(!candidates) return [{json:$json}]
// Prefer shared topic words when the small embedding model ranks Danish titles closely.
const words=s=>new Set(s.toLowerCase().match(/[a-zæøå]{4,}/g)||[])
const terms=words(issue.title+' '+issue.body)
const rank=t=>t.score+0.08*[...words(t.title)].filter(w=>terms.has(w)).length
const history=candidates.sort((a,b)=>rank(b)-rank(a)).slice(0,3)
return [{json:{...rest,issue,history,memoryStatus:'OK'}}]
