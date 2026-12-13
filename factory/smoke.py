"""Use the production handler with in-memory GitHub fixtures. No remote writes."""
import os, runner
issue=dict(number=1,title='Vis ét spørgsmål',body='Vis et spørgsmål med tre svarmuligheder.',state='open',
           author_association='OWNER',labels=[dict(name='Ideas')])
def fixture(method,path,body=None):
    if path.startswith('issues?'): return [issue]
    if path=='issues/1': return issue
    if '/comments' in path:
        if body: print(body['body'],flush=True)
        return []
    if path.endswith('/labels'):
        issue['labels']=[dict(name=x) for x in body['labels']]
        print(issue['labels'],flush=True)
        return issue['labels']
    raise ValueError(path)
runner.github=fixture
runner.key=os.environ['FACTORY_KEY']
runner.ThreadingHTTPServer(('127.0.0.1',8766),runner.Handler).serve_forever()
