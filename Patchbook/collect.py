"""Build a local cache of the public, live-version reports. Requires Python 3.10+, curl and lxml."""
import json, re, subprocess, time, os
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from lxml import html

os.chdir(Path(__file__).resolve().parent)
cache = Path('cache')
cache.mkdir(exist_ok=True)
base = 'https://soongi.top/zh-cn/patch-notes/'
def download(url):
    return subprocess.check_output(['curl.exe','--compressed','-fsSL','--connect-timeout','7','--max-time','28',url]).decode('utf8')

def parse(page):
    scripts = html.fromstring(page).xpath('//script/text()')
    text = ''.join(json.loads(s[19:-1])[1] for s in scripts if s.startswith('self.__next_f.push([1,'))
    return json.JSONDecoder().raw_decode(text.split('"initialPatchNotes":')[-1])[0]

def collect(v):
    file = cache / (v+'.json')
    if file.exists(): return
    try:
        assert re.fullmatch(r'\d+\.\d+[ab]?',v)
        report = parse(download(base+v))['report']
        assert report['patchVersion']==v
        save(report,file)
        print(v, len(report['entries']),flush=True)
    except Exception as e:
        print('Error',v,str(e)[:180],flush=True)
    time.sleep(.55)

def save(obj,file):
    file.write_text(json.dumps(obj,ensure_ascii=False),encoding='utf8')

if __name__=='__main__':
    root = parse(download(base))
    versions = [r['patchVersion'] for r in root['index']['patches']]
    save(versions, cache/'versions.json')
    save(root['report'],cache/(versions[0]+'.json'))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(collect,versions[1:]))
