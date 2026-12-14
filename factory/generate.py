import json, pathlib, uuid, subprocess
def workflow(name,code):
    def node(label,kind,params,x,version):
        return dict(id=str(uuid.uuid5(uuid.NAMESPACE_URL,name+label)),name=label,type='n8n-nodes-base.'+kind,
                    typeVersion=version,parameters=params,position=[x,0])
    nodes=[node('Hvert minut','scheduleTrigger',{'rule':{'interval':[{'field':'minutes','minutesInterval':1}]}},0,1.2),
           node('Manuel test','manualTrigger',{},0,1),node(name,'code',{'jsCode':code},320,2)]
    nodes[1]['position'][1]=180
    return dict(id='Quiz'+name.split()[0],name='Quiz · '+name,active=False,nodes=nodes,
                connections={n['name']:{'main':[[dict(node=name,type='main',index=0)]]} for n in nodes[:2]},
                settings={'executionOrder':'v1'})
if __name__=='__main__':
    root=pathlib.Path('factory')
    for file in sorted(root.glob('[0-9]*.js')):
        code=(root/'common.js').read_text()+file.read_text()
        flow=workflow(file.stem.replace('_',' '),code)
        if file.stem=='01_Refinement':
            flow=json.loads(subprocess.check_output(['node',str(file)],input=json.dumps(flow),text=True))
        pathlib.Path('workflows',file.stem+'.json').write_text(json.dumps(flow,indent=2,ensure_ascii=False)+'\n')
