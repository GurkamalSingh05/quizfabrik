// Build the n8n graph from the two standard triggers supplied by generate.py.
const fs = require('node:fs')
const { createHash } = require('node:crypto')
const flow = JSON.parse(fs.readFileSync(0,'utf8'))
flow.nodes.length = 2
flow.connections = {}
const read = file => fs.readFileSync(__dirname+'/'+file,'utf8').trim()
const common = read('common.js')
const id = name => createHash('sha256').update(flow.id+'/'+name).digest('hex')
  .slice(0,32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5')
function node(name,kind,version,x,y,parameters,notes,settings={}){
  flow.nodes.push({id:id(name),name,type:'n8n-nodes-base.'+kind,typeVersion:version,
    position:[x,y],parameters,notes,...settings})
  return name
}
function code(name,x,y,jsCode,notes,bridge=false){
  return node(name,'code',2,x,y,{jsCode:(bridge?common+'\n\n':'')+jsCode},notes)
}
function decision(name,x,y,field,notes){
  return node(name,'if',2.2,x,y,{conditions:{
    options:{caseSensitive:true,leftValue:'',typeValidation:'strict',version:2},
    conditions:[{id:id(field),leftValue:'={{ $json.'+field+' }}',rightValue:'',
      operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'},options:{}},notes)
}
function link(from,to,port=0){
  const outputs=(flow.connections[from]??={main:[]}).main
  outputs[port]=[{node:to,type:'main',index:0}]
}

function start(first){
  for(const trigger of flow.nodes.slice(0,2)) link(trigger.name,first)
}
function finish(){
  process.stdout.write(JSON.stringify(flow))
}
module.exports={read,node,code,decision,link,start,finish}
