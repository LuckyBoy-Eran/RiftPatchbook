"""Assemble one self-contained file with no runtime dependencies."""
import json, base64, os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
def read(file):
    return Path(file).read_text('utf-8-sig')
data=json.loads(read('history.json'))
icons=json.loads(read('../Portraits/icons.json'))
sheets={}
for key,hero in data['heroes'].items():
    image,x,y,w,h=icons[key]
    assert w==h==48
    if image not in sheets:
        blob=base64.b64encode(Path('../Portraits',image).read_bytes()).decode()
        sheets[image]=f'.i{len(sheets)}{{background-image:url(data:image/png;base64,{blob})}}'
    hero['face']=[list(sheets).index(image),x/432*100,y/96*100]
raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
page=read('template.html').replace('/*SHEETS*/','\n'.join(sheets.values())).replace('/*UPDATE*/',read('official.js')+'\n'+read('online.js')).replace('/*RELEASE*/',read('release.js')).replace('/*DATA*/',raw)
Path('../英雄版本查询.html').write_text(page,'utf8')
