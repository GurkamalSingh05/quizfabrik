"""Generate a read-only demonstration from production refinement nodes."""
import json
from pathlib import Path
flow=json.loads(Path('workflows/01_Refinement.json').read_text())
flow.update(id='QuizRecall',name='DEMO · Genfind opgaver',active=False)
names=['Manuel test','Sæt Refining','Lav embedding med Ollama','Find lignende opgaver','Vælg op til tre opgaver','Prompt og skabelon','Spørg Qwen3 via Ollama','Kontrollér AI-svar']
nodes={n['name']:n for n in flow['nodes']}
flow['nodes']=[nodes[name] for name in names]
nodes[names[1]]['parameters']['jsCode']="""return [{json:{issue:{number:0,title:'Vis point efter quizzen',body:'Vis spillerens samlede resultat efter fem Git-spørgsmål.'},answers:[]}}]"""
flow['connections']={a:{'main':[[{'node':b,'type':'main','index':0}]]} for a,b in zip(names,names[1:])}
data=json.dumps(flow,ensure_ascii=False)
assert '8765' not in data and 'FACTORY_KEY' not in data
Path('.runtime/checks').mkdir(parents=True,exist_ok=True)
Path('.runtime/checks/recall.json').write_text(data)
