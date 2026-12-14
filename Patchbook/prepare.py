"""Normalize downloaded reports into the compact offline dataset."""
import datetime, json, os, re, sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'cache/libs')
from pypinyin import lazy_pinyin

def read(name):
    return json.loads(Path(name).read_text('utf-8-sig'))
def cn(d):
    return d.get('zh_CN') or d.get('zh_TW') or d.get('en_US') or ''
def impact(obj):
    return {'adjustment':'调整','buff':'增强','nerf':'削弱'}[obj['impact']]

def load_roster():
    if not Path('cache/heroes.json').exists():
        from collect import download
        Path('cache/heroes.json').write_text(download('https://game.gtimg.cn/images/lol/act/img/js/heroList/hero_list.js'),'utf8')
    keys={h['alias'].lower(): h['keywords'] for h in read('cache/heroes.json')['hero']}
    extra={'Camille':'腿姐,青钢腿','Darius':'诺手,小学生之手','MonkeyKing':'猴子,悟空,Wukong',
           'Yasuo':'快乐风男,风男','Yone':'封魔,永恩哥','Renata':'烈娜塔,炼金女爵','Kaisa':'卡萨,卡莎',
           'Jhin':'烬,戏命,瘸子','KogMaw':'大嘴','KSante':'奎桑提,黑哥','Mordekaiser':'铁男,金属大师',
           'Graves':'男枪','Fiora':'剑姬','Leona':'日女,女坦','Teemo':'提百万','Thresh':'锤石',
           'Chogath':'大虫子','Aatrox':'剑魔','Malphite':'石头人','Viego':'破败王','Sylas':'偷男',
           'Riven':'锐萌萌','Zed':'火影','LeeSin':'瞎子,盲仔','Sett':'劲夫','DrMundo':'蒙多'}
    roster={}
    for c in read('../Cooldowns.json')['champions']:
        key=c['id']
        words=[key,c['title'],c['name'],*keys.get(key.lower(),'').split(','),*extra.get(key,'').split(',')]
        for name in [c['name'],c['title']]:
            p=lazy_pinyin(re.sub('[ ·]','',name))
            words.extend([''.join(p),''.join(x[0] for x in p)])
        roster[key]=dict(name=c['name'],title=c['title'],initials=words[-1],keys=list(dict.fromkeys(w.lower() for w in words if w)),history=[])
    return roster

def generate():
    heroes=load_roster()
    dates=read('dates.json')
    patches={}
    prior=datetime.date.max
    for v in read('cache/versions.json'):
        day=datetime.date.fromisoformat(dates[v])
        assert day<prior,v
        prior=day
        r=read(f'cache/{v}.json')
        assert r['patchVersion']==v
        url=r['officialSource']['urls'].get('zh_CN','')
        patches[v]=dict(date=dates[v],url=url if url.startswith(('https://lol.qq.com/','https://www.leagueoflegends.com/')) else '')
        for e in r['entries']:
            if e['kind']!='champion':continue
            hero=heroes[e['id']]
            rows=[]
            for c in e['changes']:
                skill=c['section']
                label=cn(c['label']) or '改动'
                if skill=='stats':skill='属性'
                if skill=='P':skill='被动'
                before,after=cn(c['before']),cn(c['after'])
                assert after or before
                rows.append([skill,cn(c.get('sectionName',{})),label,before,after,impact(c)])
            assert rows and not any(i['v']==v for i in hero['history'])
            hero['history'].append(dict(v=v,type=impact(e),rows=rows))
    assert all(h['history'] for h in heroes.values())
    out=dict(patches=patches,heroes=heroes)
    Path('cache/base.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),'utf8')
    print(len(heroes),len(patches),sum(len(h['history']) for h in heroes.values()),sum(len(i['rows']) for h in heroes.values() for i in h['history']))
if __name__=='__main__':generate()
