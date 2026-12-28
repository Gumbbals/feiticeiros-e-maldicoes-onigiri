#!/usr/bin/env python3
"""Backup completo do Firestore do site de F&M (projeto santuario-fm-onigiri), só leitura.
Usa o token do gcloud do Cloud Shell; percorre todas as coleções e subcoleções; grava JSON gzip e contagens."""
import json, gzip, subprocess, sys, time, urllib.request, urllib.parse, os
P = sys.argv[1] if len(sys.argv) > 1 else 'santuario-fm-onigiri'
BASE = f'https://firestore.googleapis.com/v1/projects/{P}/databases/(default)/documents'
TK = {'v': None, 't': 0}
def tok():
    if time.time() - TK['t'] > 1500:
        TK['v'] = subprocess.check_output(['gcloud', 'auth', 'print-access-token'], text=True).strip(); TK['t'] = time.time()
    return TK['v']
def req(url, body=None):
    for tent in range(6):
        try:
            r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, method='POST' if body is not None else 'GET',
                                       headers={'Authorization': 'Bearer ' + tok(), 'Content-Type': 'application/json', 'x-goog-user-project': P})
            with urllib.request.urlopen(r, timeout=60) as f: return json.loads(f.read() or b'{}')
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 503): time.sleep(2 ** tent); continue
            raise RuntimeError(f'{e.code} {url} {e.read()[:300]}')
    raise RuntimeError('muitas tentativas: ' + url)
def colecoes(caminho):
    out, pt = [], None
    while True:
        b = {'pageSize': 300}; b.update({'pageToken': pt} if pt else {})
        r = req((BASE + '/' + caminho if caminho else BASE) + ':listCollectionIds', b)
        out += r.get('collectionIds', []); pt = r.get('nextPageToken')
        if not pt: return out
DOCS, CONT = [], {}
def percorre(pai, col):
    pt = None
    while True:
        q = {'pageSize': 300, 'showMissing': 'true'}; q.update({'pageToken': pt} if pt else {})
        r = req(f'{BASE}/{pai + "/" if pai else ""}{urllib.parse.quote(col)}?' + urllib.parse.urlencode(q))
        for d in r.get('documents', []):
            nome = d['name'].split('/documents/', 1)[1]
            DOCS.append({'path': nome, 'fields': d.get('fields', {}), 'createTime': d.get('createTime'), 'updateTime': d.get('updateTime')})
            chave = '/'.join(nome.split('/')[0::2])  # tipo de coleção (ex.: users/char)
            CONT[chave] = CONT.get(chave, 0) + 1
            for sub in colecoes(nome): percorre(nome, sub)
        pt = r.get('nextPageToken')
        if not pt: return
for c in colecoes(''):
    print('coleção', c, flush=True); percorre('', c)
dia = time.strftime('%Y%m%d-%H%M')
os.makedirs(os.path.expanduser('~/fm-backup'), exist_ok=True)
arq = os.path.expanduser(f'~/fm-backup/firestore-{P}-{dia}.json.gz')
with gzip.open(arq, 'wt', encoding='utf-8') as f: json.dump({'projeto': P, 'quando': dia, 'contagens': CONT, 'documentos': DOCS}, f, ensure_ascii=False)
# conferência: relê o arquivo e compara contagens
with gzip.open(arq, 'rt', encoding='utf-8') as f: x = json.load(f)
assert len(x['documentos']) == len(DOCS)
print('BACKUP|ok|' + arq + '|' + str(len(DOCS)) + ' documentos|' + str(os.path.getsize(arq)) + ' bytes')
for k, v in sorted(CONT.items()): print('  ', k, v)
