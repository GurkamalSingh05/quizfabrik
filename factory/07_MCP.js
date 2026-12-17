// One authenticated endpoint. Only the search term is supplied by the caller.
const flow=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
const [server,tool]=flow.nodes
Object.assign(server,{name:'MCP Server Trigger',type:'@n8n/n8n-nodes-langchain.mcpTrigger',
  typeVersion:2.1,webhookId:server.id,parameters:{path:'quiz-memory',authentication:'bearerAuth'},
  credentials:{httpBearerAuth:{id:'QuizMemoryBearer07',name:'Quiz MCP'}}})
const statement=`MATCH (t:Task) WHERE t.outcome='merged'
AND size(trim($term)) IN range(2,60) AND toLower(t.title) CONTAINS toLower(trim($term))
OPTIONAL MATCH (t)-[:CHANGED]->(f:File) WHERE f.path STARTS WITH 'quiz/'
RETURN t.number, left(t.title,100), collect(DISTINCT left(f.path,100))[..4]
ORDER BY t.number DESC LIMIT 3`
Object.assign(tool,{name:'search_past_tasks',type:'n8n-nodes-base.httpRequestTool',
  typeVersion:4.2,position:[220,220],parameters:{
    toolDescription:'Find up to three merged quiz tasks by a Danish word in their title.',
    method:'POST',url:'http://neo4j:7474/db/neo4j/tx/commit',
    sendHeaders:true,headerParameters:{parameters:[{name:'Authorization',value:"={{ 'Basic ' + $env.MEMORY_AUTH }}"}]},
    sendBody:true,specifyBody:'json',
    jsonBody:`={{ {statements:[{statement:${JSON.stringify(statement)},parameters:{term:$fromAI('term','Danish title keyword','string')} }]} }}`,
    options:{timeout:5000,redirect:{redirect:{followRedirects:false}}}
  }})
flow.connections={[tool.name]:{ai_tool:[[{node:server.name,type:'ai_tool',index:0}]]}}
flow.settings.saveDataSuccessExecution='none'
flow.settings.saveDataErrorExecution='none'
process.stdout.write(JSON.stringify(flow))
