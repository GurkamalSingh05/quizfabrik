// Only the runner sees the model server. Codex talks to loopback in this container.
const fs = require('node:fs')
const http = require('node:http')
const {spawn} = require('node:child_process')
const lines = require('node:readline').createInterface({input:process.stdin})
const send = data => console.log(JSON.stringify(data))
const pending = new Map()
let seq=0
const server = http.createServer(async (req,res)=>{
  if(req.method!=='POST'||req.url!=='/v1/responses') return res.writeHead(404).end()
  let text=''
  for await (const chunk of req) text+=chunk
  const id=++seq
  pending.set(id,res)
  send({id,request:JSON.parse(text)})
})
lines.once('line',line=>{
  const {files,prompt,schema}=JSON.parse(line)
  const str={type:'string'}
  schema.properties.edits={type:'array',items:{type:'object',additionalProperties:false,
    properties:{file:str,find:str,replace:str},required:['file','find','replace']}}
  schema.required.push('edits')
  fs.mkdirSync('/tmp/home')
  fs.mkdirSync('/tmp/quiz')

  fs.writeFileSync('schema.json',JSON.stringify(schema))
  lines.on('line',line=>{
    const {id,chunk}=JSON.parse(line)
    const res=pending.get(id)
    if(!res) return
    if(!res.headersSent) res.writeHead(200,{'Content-Type':'text/event-stream'})
    if(chunk!==null) res.write(chunk)
    else { res.end(); pending.delete(id) }
  })
  server.listen(11434,'127.0.0.1',()=>{
    const child=spawn('codex',['exec','--ephemeral','--skip-git-repo-check',
      '-s','read-only','--ignore-user-config','-m','qwen2.5:1.5b','-c','model_provider="localquiz"',
      '-c','model_providers.localquiz={name="Local",base_url="http://127.0.0.1:11434/v1",wire_api="responses"}',
      '-c','features.shell_snapshot=false','--output-schema','schema.json','-o','result.json','-'],
      {stdio:['pipe',2,2]})
    child.stdin.end(JSON.stringify({files,task:prompt}))
    child.on('close',code=>{
      if(code!==0) process.exit(1)
      const result=JSON.parse(fs.readFileSync('result.json','utf8'))
      if(result.status==='done'){
        for(const {file,find,replace} of result.edits){
          const key=file.replace(/^quiz\//,'')
          if(!Object.hasOwn(files,key) || !find || files[key].split(find).length!==2)
            throw Error('Unknown file or ambiguous replacement')
          files[key]=files[key].replace(find,()=>replace)
        }
      }
      delete result.edits
      send({result,files})
      server.close()
      lines.close()
      process.stdin.destroy()
    })
  })
})
