"""Generate an inactive classroom copy. Replace every GitHub bridge with fixtures."""
import json
from pathlib import Path

flow = json.loads(Path('workflows/01_Refinement.json').read_text())
flow.update(id='QuizDemo01', name='DEMO · 01 Refinement · fiktivt issue', active=False)
fixture = """
const example = {number:42, title:'Vis et Git-spørgsmål', body:'Vis ét dansk spørgsmål med tre svar uden klikfunktion.',
  labels:[{name:'Ideas'}], state:'open', author_association:'OWNER'}
const api = async (path, body) => {
  if (path.startsWith('issues?')) return [example]
  if (path.includes('/comments')) return []
  if (path.endsWith('/labels')) return body.labels
  if (path==='issues/42') return $json.issue
  throw Error('Ukendt testdata')
}
"""
for node in flow['nodes']:
    params = node['parameters']
    code = params.get('jsCode','')
    if node['name'] == 'Sæt Refining':
        params['jsCode'] = code = code.replace('Boolean($env.MEMORY_AUTH)', 'false')
    if code.startswith('const call ='):
        params['jsCode'] = fixture + code[code.index('const states='):]
    if node['type'].endswith('.httpRequest'):
        assert params['url'] in ('http://host.docker.internal:11434/api/generate','http://host.docker.internal:11434/api/embed')
    node['id']='demo-'+node['id']
data = json.dumps(flow, ensure_ascii=False, indent=2)
assert '8765' not in data and 'FACTORY_KEY' not in data
Path('.runtime/checks').mkdir(parents=True, exist_ok=True)
Path('.runtime/checks/demo.json').write_text(data)

# Each demo starts from a known state, so it can also run independently.
for number, label in [('02','Approved'),('03','Building'),('04','Your QA')]:
    source = next(Path('workflows').glob(number+'_*.json'))
    flow = json.loads(source.read_text())
    flow.update(id='QuizDemo'+number, name='DEMO · '+source.stem.replace('_',' ')+' · fiktivt issue',active=False)
    mock = """
const call = async ({op,path,method,body}) => {
  const issue={number:42,title:'Vis ét Git-spørgsmål',body:'Vis tre svar uden klikfunktion.',
    author_association:'OWNER',state:'open',labels:[{name:'LABEL'}]}
  if(op==='result') return 'LABEL'==='Building'
    ? {number:42,id:'demo',status:'done',message:'Simuleret resultat'} : {}
  if(op==='start'||op==='ack') return {}
  if(path.startsWith('issues?')) return [issue]
  if(path==='issues/42') return issue
  if(path.includes('/comments')) return [{id:1,body:'<!-- quizfabrik:spec --> Vis tre svar',author_association:'OWNER'}]
  if(path.endsWith('/labels')) return body.labels
  if(path==='pulls') return {number:43}
  if(path.startsWith('pulls?')){
    const repo={full_name:'demo/quiz'}
    return 'LABEL'==='Your QA' ? [{head:{ref:'issue-42',repo},base:{repo},state:'closed',merged_at:'demo'}] : []
  }
  throw Error('Ukendt testdata')
}
""".replace('LABEL',label)
    for node in flow['nodes']:
        params=node['parameters']
        code=params.get('jsCode','')
        if code.startswith('const call ='):
            params['jsCode']=mock+code[code.index('const api ='):]
        node['id']='demo-'+node['id']
    data=json.dumps(flow, ensure_ascii=False, indent=2)
    assert 'httpRequest' not in data and 'FACTORY_KEY' not in data
    directory=Path('.runtime/checks/demos')
    directory.mkdir(exist_ok=True)
    (directory/source.name).write_text(data)
