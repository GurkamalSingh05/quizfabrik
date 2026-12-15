"""One disposable agent per job. No bind mounts, network or host credentials."""
import json, re, secrets, subprocess, threading
from http.client import HTTPConnection
from pathlib import Path

IMAGE = 'quizfabrik-agent:1'
LIMIT = 2_000_000
MODEL = 'qwen2.5:1.5b'

def command(name):
    return ['docker','run','--name',name,'--rm','-i','--pull=never',
            '--network=none','--read-only','--cap-drop=ALL','--user=1000:1000',
            '--security-opt=no-new-privileges','--memory=768m','--pids-limit=96',
            '--tmpfs','/tmp:rw,nosuid,nodev,size=64m,mode=1777',
            '--tmpfs','/home/node:rw,nosuid,nodev,size=32m,uid=1000,gid=1000',
            '-e','CODEX_HOME=/home/node',IMAGE]

def validate(files):
    if not isinstance(files,dict) or not files or len(files)>100:
        raise ValueError('Invalid file set')
    for name,text in files.items():
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,100}\.(js|css|html|svg)',name):
            raise ValueError('Invalid quiz filename')
        if not isinstance(text,str) or chr(0) in text:
            raise ValueError('Invalid quiz content')
    if sum(len(v.encode()) for v in files.values())>LIMIT:
        raise ValueError('Oversized quiz')

def snapshot(folder):
    quiz=folder/'quiz'
    if quiz.is_symlink() or any(p.is_symlink() or not p.is_file() for p in quiz.iterdir()):
        raise ValueError('Only regular quiz files allowed')
    files={p.name:p.read_text() for p in quiz.iterdir() if p.name!='.gitkeep'}
    validate(files)
    return files

def relay(request,send):
    # No arbitrary URL, provider selection, forwarded headers or redirects.
    task = [x for x in request['input'] if x.get('role')=='user'][-1]
    body={'input':[task],'text':request['text'],'instructions':(
        'You are a coding agent. Return JSON with status done, question or stuck, message, '
        'and edits array of {file,find,replace}. Use exact unique substrings of existing files. '
        'Only edit requested code. No shell. Runner runs tests. /no_think')}
    body.update(model=MODEL,stream=True,store=False)
    conn=HTTPConnection('127.0.0.1',11434,timeout=180)
    try:
        conn.request('POST','/v1/responses',json.dumps(body),{'Content-Type':'application/json'})
        response=conn.getresponse()
        if response.status!=200:
            raise RuntimeError('Ollama '+str(response.status)+' '+response.read(256).decode())
        for line in response:
            send(line.decode())
        send(None)
    finally:
        conn.close()

def isolated(folder,prompt,log):
    files=snapshot(folder)
    targets={k:v for k,v in files.items() if k in prompt}
    if not targets:
        targets={k:v for k,v in files.items() if k in ('index.html','quiz.js')}
    if sum(map(len,targets.values()))+len(prompt)>8000:
        return dict(status='question',message='Kan opgaven afgrænses til en mindre fil eller ændring?')
    schema=json.loads(Path(__file__).with_name('schema.json').read_text())
    name='quiz-agent-'+secrets.token_hex(8)
    def stop():
        subprocess.run(['docker','rm','-f',name],capture_output=True,timeout=15)
    with subprocess.Popen(command(name),stdin=subprocess.PIPE,stdout=subprocess.PIPE,
                          stderr=log,text=True) as proc:
        timer=threading.Timer(1800,stop)
        timer.start()
        def send(obj):
            proc.stdin.write(json.dumps(obj)+'\n')
            proc.stdin.flush()
        try:
            send(dict(files=targets,prompt=prompt,schema=schema))
            for _ in range(4):
                msg=json.loads(proc.stdout.readline(4*LIMIT))
                if 'request' in msg:
                    relay(msg['request'],lambda chunk:send(dict(id=msg['id'],chunk=chunk)))
                    continue
                if proc.wait(timeout=10)!=0:
                    raise RuntimeError('Agent exit')
                result=msg['result']
                if result['status'] not in ('question','stuck','done') or not isinstance(result['message'],str):
                    raise ValueError('Bad agent response')
                if result['status']=='done':
                    changes=msg['files']
                    validate(changes)
                    if targets.keys()!=changes.keys():
                        raise ValueError('Unexpected file set')
                    for key,text in changes.items():
                        if files.get(key)!=text:
                            (folder/'quiz'/key).write_text(text)
                    if not result['message'].strip():
                        result['message']='Runneren registrerede ændringer i '+', '.join(k for k in changes if files[k]!=changes[k])
                return result
            raise RuntimeError('Too many model calls')
        finally:
            timer.cancel()
            if proc.poll() is None:
                stop()
