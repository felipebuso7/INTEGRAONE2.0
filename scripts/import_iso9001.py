"""Prévia por padrão. --sql produz arquivo privado para revisão e aplicação via CLI."""
import sys, pathlib, openpyxl, re, hashlib, json
from collections import Counter
path = pathlib.Path(sys.argv[1])
book = openpyxl.load_workbook(path, data_only=True)
digest = hashlib.sha256(path.read_bytes()).hexdigest()
items = {}
counts = Counter()
for sheet in book.worksheets:
    preview = sheet.title.startswith('Preparação ISO 2026')
    if not preview and not sheet.title.startswith('Requisito '):
        continue
    year = '2026' if preview else '2015'
    col = next(i for i,c in enumerate(sheet[2]) if c.value == 'REQUISITO')
    assert sheet[2][col+6].value.strip() == 'EVIDÊNCIAS'
    heading = None
    for i,row in enumerate(sheet.values,1):
        value = str(row[col] or '').strip()
        if i < (7 if preview else 5) or not value or (preview and i>=40):
            continue
        match = re.match(r'^(\d+(?:\.\d+)*)',value)
        if match:
            heading = match[1]
            continue
        assert heading
        clause = heading
        if not preview and sheet.title=='Requisito 10' and heading=='5.1.2':
            clause='10.2'
        if not preview and sheet.title=='Requisito 9' and 41<=i<=44:
            clause='9.3.3'
        counts[sheet.title]+=1
        key=(year,clause,' '.join(value.casefold().split()))
        item=items.setdefault(key,dict(year=year,clause=clause,question=value,origin=[],evidence=''))
        item['origin'].append(f'{sheet.title} L{i} ({heading})')
        if row[col+6]:
            item['evidence']+=str(row[col+6])+'\n'
if [counts[f'Requisito {n}'] for n in range(4,11)] != [13,26,20,33,119,27,12]:
    raise ValueError('Layout ou volume inesperado')
print(counts, 'unique',len(items),'corrected',sum(x['clause'] in ('10.2','9.3.3') for x in items.values()))
if '--sql' in sys.argv:
    payload=json.dumps(list(items.values()),ensure_ascii=False)
    if '$questions$' in payload: raise ValueError('Delimitador inválido')
    template=pathlib.Path(__file__).with_suffix('.sql').read_text(encoding='utf8')
    pathlib.Path(sys.argv[sys.argv.index('--sql')+1]).open('x',encoding='utf8').write(template.replace('@digest',digest).replace('@payload',payload))
