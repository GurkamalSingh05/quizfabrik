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
    if code.startswith('const call ='):
        params['jsCode'] = fixture + code[code.index('const states='):]
    if node['type'].endswith('.httpRequest'):
        assert params['url']=='http://host.docker.internal:11434/api/generate'
    node['id']='demo-'+node['id']
data = json.dumps(flow, ensure_ascii=False, indent=2)
assert '8765' not in data and 'FACTORY_KEY' not in data
Path('.runtime/checks').mkdir(parents=True, exist_ok=True)
Path('.runtime/checks/demo.json').write_text(data)
