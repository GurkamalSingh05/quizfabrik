// n8n Code node helpers. Queries are fixed. All issue text goes in parameters.
const query=async(statement,parameters={})=>{
  const result=await this.helpers.httpRequest({
    method:'POST',url:'http://neo4j:7474/db/neo4j/tx/commit',json:true,timeout:15000,
    headers:{Authorization:'Basic '+$env.MEMORY_AUTH},
    body:{statements:[{statement,parameters}]}
  })
  if(result.errors.length) throw Error(result.errors[0].code)
  return result.results[0].data.map(d=>d.row[0])
}
const embed=async input=>{
  const result=await this.helpers.httpRequest({
    method:'POST',url:'http://host.docker.internal:11434/api/embed',json:true,timeout:30000,
    body:{model:'all-minilm:22m',input:input.slice(0,900),keep_alive:'1m'}
  })
  const v=result.embeddings[0]
  if(v.length!==384||!v.every(Number.isFinite)) throw Error('Ugyldig vektor')
  return v
}
