"""Small Streamable HTTP client for the runner's one fixed local tool."""
import json
import re
from http.client import HTTPConnection

def search_past_tasks(term, token):
    if not isinstance(term, str) or not re.fullmatch(r'[\w -]{2,60}', term.strip()):
        raise ValueError('Invalid keyword')
    headers = {'Authorization': 'Bearer '+token, 'Content-Type': 'application/json',
               'Accept': 'application/json, text/event-stream'}
    def post(method, params, number=None):
        msg = dict(jsonrpc='2.0', method=method, params=params)
        if number is not None:
            msg['id'] = number
        conn = HTTPConnection('127.0.0.1', 5678, timeout=8)
        try:
            conn.request('POST', '/mcp/quiz-memory', json.dumps(msg), headers)
            r = conn.getresponse()
            if r.status not in (200, 202):
                raise ValueError('MCP HTTP '+str(r.status))
            if number is None:
                return
            if r.getheader('mcp-session-id'):
                headers['Mcp-Session-Id'] = r.getheader('mcp-session-id')
            if 'event-stream' in r.getheader('Content-Type',''):
                for _ in range(32):
                    line = r.readline(16384)
                    if not line:
                        break
                    if line.startswith(b'data:') and line[5:].strip():
                        reply = json.loads(line[5:])
                        if reply.get('id') == number:
                            return reply['result']
                raise ValueError('No MCP response')
            reply = json.loads(r.read(16384))
            if reply['id'] != number:
                raise ValueError('Bad MCP id')
            return reply['result']
        finally:
            conn.close()
    info = post('initialize',dict(protocolVersion='2025-03-26',capabilities={},
                                  clientInfo=dict(name='quiz-runner',version='1')),1)
    headers['MCP-Protocol-Version'] = info['protocolVersion']
    post('notifications/initialized',{})
    result = post('tools/call',dict(name='search_past_tasks',arguments=dict(term=term.strip())),2)
    if result.get('isError'):
        raise ValueError('MCP tool failed')
    data = json.loads(result['content'][0]['text'])[0]
    if data['errors']:
        raise ValueError('Memory query failed')
    rows = [item['row'] for item in data['results'][0]['data'][:3]]
    for number, title, files in rows:
        if type(number) is not int or not isinstance(title,str) or not isinstance(files,list):
            raise ValueError('Invalid MCP row')
    return rows
