"""One-time creation of the public exam repository and its labels."""
import subprocess as sp
from runner import run
owner=run('gh','api','user','--jq','.login')
repo=owner+'/quizfabrik'
if 'origin' not in run('git','remote').splitlines():
    sp.run(['gh','repo','create',repo,'--public','--source=.','--remote=origin','--push'],check=True)
if run('git','remote','get-url','origin') not in ['https://github.com/'+repo+'.git','https://github.com/'+repo,'git@github.com:'+repo+'.git']:
    raise SystemExit('Kontrollér origin')
for name,color in zip(['Ideas','Refining','Ready for approval','Approved','Building','Waiting for you','Stuck','Your QA','Done','Flagged'],
                      ['FFDAAA','D8BBFF','FFCC89','FFACC5','BF96FF','FFC373','F07663','FFB952','83D6AC','D93F0B']):
    run('gh','label','create',name,'--repo',repo,'--color',color,'--force')
print('https://github.com/'+repo)
