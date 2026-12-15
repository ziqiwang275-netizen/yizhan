"""Read-only inputs, deterministic B21/B22 review reports. Python standard library."""
import csv, json, hashlib, re
from collections import Counter, defaultdict
from pathlib import Path
D = Path(__file__).resolve().parent
S = D.parent
R = D.parents[4]
A = S/'b21'
F = S/'final'
P = S/'b13'/'phase3'
def read(p): return p.read_text(encoding='utf-8-sig')
def load(p): return json.loads(read(p))
def rows(p):
    with p.open(encoding='utf-8-sig',newline='') as f: return list(csv.DictReader(f))
def write(p,headers,data):
    with p.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f,quoting=csv.QUOTE_ALL)
        w.writerow(headers.split('|'))
        w.writerows(data)
def rel(p): return p.relative_to(R).as_posix()
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def join(v): return ' | '.join(map(str,v))
def size(v): return round(v/1048576,3)
def xy(a): return ','.join(map(str,a))
def check(cond,label):
    if not cond: raise ValueError(label)
ref=load(F/'selection.json')
trace=load(D/'trace.json')
review=load(A/'review.json')
font=load(D/'characters.json')
master=rows(R/'docs/美术重制资源清单_v0.0.1.csv')
scope={r['编号']:r for r in master if r['范围']!='配置预留'}
check(len(scope)==232 and all((R/r['源稿位置']).is_file() for r in scope.values()),'source')
coverage={r['ID']:r for r in rows(F/'coverage.csv')}
check(coverage.keys()==scope.keys(),'scope')
parts=json.loads(read(S/'b16/parts.js').split('=',1)[1].strip().rstrip(';'))
check(len(parts)==18,'clay')
manifest=[]
files={}
aliases={}
def record(f,tier,use,w,h,b,sha,policy,anchor='',slice_='',via=''):
    p=R/f
    check(p.stat().st_size==b and digest(p)==sha,f)
    check(f not in files,f)
    if w: check(max(w,h)<=2048,f)
    files[f]=(tier,b,w*h*4)
    manifest.append([tier,use,f,w,h,b,w*h*4,sha,policy,anchor,slice_,via])
def replaced(f):
    return '/home/parts/' in f and not re.search(r'/(back_\w+|front_(flowers|tape)|leaf_leaf)\.webp$',f)
def policy(f):
    if '/home/' in f or '/B02/' in f: return '首页按画幅'
    if '/B08/' in f or '/b08/' in f: return '经营与图鉴按页'
    if '/B07/' in f or '/b07/' in f: return '选关与回执按页'
    if '/B01/' in f: return '通用按需'
    return '局内按主题与画幅'
bindings={r['路径']:r for r in rows(P/'bindings.csv')}
for name,tier in [('base','基础'),('optional','选配')]:
    for a in ref[name]:
        f=a['file']
        old=replaced(f)
        rule='B20 动态绘制，保留旧版对照' if old else ('静景不加载' if tier=='选配' else policy(f))
        x=bindings.get(f,{})
        anchor=x.get('锚点或定位方式','')
        border=x.get('切分保护LTRB或说明','')
        via=x.get('定位依据','') or a['kind']
        if a['kind']=='二期':
            group=a['usage']
            via=rel(S/'b13/phase2'/group/'manifest.json')
            anchor='见 placement.csv，按键定位' if group=='daily' else '0,0 左上，见 placement.csv'
            border='按原组件' if group=='daily' else '按源框裁切'
            rule={'daily':'每日按题目','workshop':'每日工位按题目','home':'首页按画幅','play':'六列与夜市按画幅'}[group] if not old else rule
        if a['kind']=='局内分件':
            anchor='继承原绘制键 '+a['usage']
            via=a['location']
        if a['kind']=='图集':
            anchor='按切片';border='按切片';via='slices.csv'
        if tier=='选配':
            anchor='随环境层定位';via=rel(F/'selection.json')+'#optionalSets'
        record(f,'旧首页' if old else tier,a['usage'],a['width'],a['height'],a['bytes'],a['sha256'],rule,anchor,border,via)
        for src in a['sources']: aliases.setdefault(src,set()).add(f)
for a in rows(F/'hold.csv'):
    record(a['项目相对路径'],'旧图集',a['用途'],int(a['宽']),int(a['高']),int(a['字节']),a['SHA256'],'对照禁用，选关沿用原坐标')
clay={}
for k,a in parts.items():
    f=clay[k]=rel(S/'b16'/a['src'])
    rule='挂牌' if k in ('jade','brass','wine','vermilion') else '货架与箱体' if k in ('well','contact','carton') else '界面按需'
    record(f,'材质',k+' · '+a['role'],a['width'],a['height'],a['bytes'],a['sha256'],rule,xy(a['anchor']),xy([a['slice']]*4),'B16 parts.js / clay.js')
ttf=D/'yizhan-round.ttf'
record(rel(ttf),'字体','Yizhan Round 700',0,0,ttf.stat().st_size,digest(ttf),'替代 B17 字库，随附 OFL.txt。字形缓存另计')
active=[r for r in manifest if r[0] in ('基础','材质','字体')]
check(len(set(r[7] for r in active))==len(active),'duplicate candidate')
write(D/'manifest.csv','分类|用途|项目路径|宽|高|字节|整图RGBA8|SHA256|加载与取舍|锚点|切分保护LTRB|定位依据',manifest)
placements=[]
for group in ('home','workshop','play','daily'):
    folder=S/'b13/phase2'/group
    m=load(folder/'manifest.json')
    def resolve(name):
        raw=rel(folder/name)
        return sorted({raw,*aliases.get(raw,[]),*ref['bindings'].get(raw,[])} & {r[2] for r in active})
    if group=='daily':
        for scene in m['scenes']:
            for k,name in {**scene['keys'],**scene['clips']}.items():
                for f in resolve(name):
                    placements.append([group,scene['key'],scene['window'],k,f,'按组件','按布局',m['layout']])
    else:
        for scene in m['entries']:
            for p in scene['parts']:
                for f in resolve(p['file']):
                    src=p['src']
                    dst=p.get('dest',p.get('dst'))
                    placements.append([group,scene.get('key',scene.get('id')),scene['window'],p.get('role',p.get('key')),f,xy(src),xy(dst),'逻辑像素' if group=='workshop' else '二倍画布'])
expected={r[2] for r in active if '/b13/phase2/' in r[2]}
check(expected.issubset({p[4] for p in placements}),list(expected-{p[4] for p in placements})[:3])
write(D/'placement.csv','模块|场景|画幅|组件|取用文件|源框xywh|落位xywh|落位单位或依据',placements)
slotInfo={(a['原页'],a['原切片'],a['原框']):a for a in rows(P/'atlas-slots.csv')}
slots=[]
for a in ref['routes']:
    f=a['page']
    x,y,w,h=a['xywh']
    m=next(r for r in active if r[2]==f)
    check(0<=x<=m[3]-w and 0<=y<=m[4]-h and [w,h]==[a['w'],a['h']],a['key'])
    b=slotInfo[(a['source'],a['id'],xy(a['original']))]
    check(a['rgbaSha256']==b['切片可见像素SHA-256'],a['key'])
    slots.append([a['theme'],a['key'],a['usage'],f,xy(a['xywh']),b['锚点'] if a.get('pivot') else '随父件定位，不单独落位',b['入柜锚点'],b['原九宫格'],a['rgbaSha256'],a['metadata']])
check(len(slots)==236,'slot count')
write(D/'slices.csv','场景|键|用途|唯一取用页|源像素xywh|锚点|入柜锚点|九宫格LTRB|B13切片指纹|原坐标依据',slots)
# Keep a separate view of the *actual* review inputs. A composited mock is never promoted by filename.
usage=defaultdict(set)
hashes={}
budget=[]
for a in trace['scenes']:
    n=mem=0
    for f in a['files']:
        img=trace['inputs'][f]
        check((R/f).stat().st_size==img['bytes'],f)
        usage[f].add(a['id']+'@'+a['win'])
        n+=img['bytes'];mem+=img['w']*img['h']*4
    budget.append([a['id'],a['win'],len(a['files']),n,mem,size(mem),join(a['files'])])
check(len(budget)==644 and len(usage)==len(trace['inputs']),'sample count')
write(D/'review-budget.csv','样本|画幅|独立输入|文件字节|源图RGBA8|MiB|实际读取路径',budget)
refs=[]
for f in sorted(usage):
    paths=set(ref['bindings'].get(f,[]))|aliases.get(f,set())
    if f in files: paths.add(f)
    valid=sorted(p for p in paths if p in files and files[p][0] in ('基础','材质','选配'))
    hashes[f]=digest(R/f)
    refs.append([f,hashes[f],len(usage[f]),join(sorted(usage[f])),'有对应候选' if valid else '校样专用，不直接入包',join(valid)])
write(D/'inputs.csv','输入|SHA256|引用组合数|样本与画幅|用途|候选对应（多页需查切片）',refs)
# Recalculate B13's 36 plans: drop old home paint, add a conservative superset of B16 skins.
plans=[]
for b in rows(P/'budgets.csv'):
    home=b['场景'].startswith('首页')
    names=['coral','biscuit','mint','cream','oat'] if home else list(parts)
    prior=set(b['引用路径'].split(' | '))
    removed=set(f for f in prior if replaced(f))
    added=set(clay[k] for k in names)
    freed=sum(files[f][2] for f in removed if f in files)
    extra=sum(files[f][2] for f in added)
    before=int(b['逐页释放后常驻'])
    plans.append([b['场景'],b['尺寸'],before,freed,extra,before-freed+extra,int(b['逐页加载峰值'])+extra,ttf.stat().st_size,join(sorted(removed)),join(sorted(added))])
write(D/'plan-budget.csv','原场景|画幅|B13原常驻|移除旧首页RGBA8|新增材质RGBA8|调整后估算常驻|保守加载峰值不扣旧件|字体文件字节另计|移除旧件|新增材质',plans)
check(len(plans)==36,'budgets')
def expand(spec):
    result=[]
    for field in spec.split():
        if ':' in field:
            first,end=field.split(':')
            group,n=first.split('-')
            result.extend(f'{group}-{i:02}' for i in range(int(n),int(end)+1))
        elif '-' in field: result.append(field)
        else: result.extend(k for k in scope if k.startswith(field+'-'))
    return list(dict.fromkeys(result))
seen=defaultdict(list)
scenes=[]
for p in review['data']:
    ids=expand('BASE '+p['assets'])
    if p['kind']=='game':
        ids+=expand('PLAY FX')
        key={'rack':'L56','boss':'L10','rush':'L4','final':'L99','lesson':'L1','relax':'L1'}.get(p['id'],p['id'])
        if key.startswith('L'):
            topic=review['levels'][int(key[1:])-1]['topic']
            if topic!='region': ids+=expand({'promo':'ENV-01','fresh':'ENV-02','night':'ENV-03','mega':'ENV-04'}[topic]+' CAT ITEM')
        else: ids+=expand('SPEC ENV CAT ITEM')
    if p['kind']=='results': ids+=expand('FLOW-08 FLOW-12:14')
    if p['kind'] in ('station','catalog'): ids+=expand('META-01 META-15')
    ids=list(dict.fromkeys(ids))
    for k in ids:
        check(k in scope,k)
        seen[k].append(p['id'])
    scenes.append([p['id'],p['title'],p['entry'],join(ids),p['id']+' × 4'])
write(D/'page-families.csv','样本|名称|工程位置|关联资源范围（含备选状态，非整组预载）|查review-budget',scenes)
recipes=[]
for p in review['data']:
    key=p['id']
    layers=['b17/ui.js','b17/paint.js','b17/actions.js','b20/motion.js']
    if p['kind']=='game':
        layers+=['b15/draw.js','b15/motion.js','b16/clay.js','b16/studio.js']
        if key.startswith('L'): layers+=['b18/session.js','b18/paint.js','b19/motion.js']
    elif p['kind'] in ('home','station','catalog'):
        layers+=['b17/counter.js']
    else: layers+=['b17/sheets.js']
    if p['kind'] in ('home','results'): layers+=['b20/style.js']
    if key=='home': layers+=['b21/home.cjs']
    sources={path for a in trace['scenes'] if a['id']==key for path in a['files']}
    skins=sorted(k for k,f in clay.items() if f in sources)
    direct=sorted(sources & {r[2] for r in active if r[0]=='基础'})
    recipes.append([key,p['title'],join(direct),join(skins),join(layers),join(digest(S/f) for f in layers),p['fx'],p['check']])
write(D/'layers.csv','样本|页面|跨画幅直接同路径基础候选（不含改名与替代件）|B16读入键（含预取）|重点绘制依据（仅供参考）|对应脚本SHA256|时序|验收',recipes)
check(seen.keys()==scope.keys(),set(scope)-set(seen))
overrides={'BASE-04':'B22 yizhan-round.ttf + OFL.txt','BASE-11':'B16 carton + 原面单','BASE-12':'B16 well + 原柜体','BASE-13':'B16 contact','HOME-08':'B16 biscuit + B17 数值','HOME-09':'B21 并列入口稿，B20 选中态待确认','HOME-10':'B21 开始或继续 + B16 coral','HOME-11':'B21 三类提醒按条件显示','FX-01':'B14 / B11 contact.js','FX-03':'B19 motion.js','FX-05':'B19 motion.js','FX-12':'B15 合签','FLOW-14':'B20 motion.js'}
specific={'BASE':'B16 材质与 B17 字形','HOME':'B16 首页 + B20 层级','PLAY':'B16 clay.js / B17 paint.js','FX':'B15 draw.js / motion.js','SPEC':'B18 教学与 B19 试拖','ENV':'B12 分景 + 开场','CAT':'B13 挂牌切片','ITEM':'B13 面单切片','FLOW':'B17 sheets.js + B20 motion.js','META':'B17 counter.js + B20','BOOK':'B08 图鉴 + B17 counter.js'}
mapping=[]
for k,r in scope.items():
    a=coverage[k]
    check(r['制作状态']==a['原美术状态'].split('，')[0],k)
    mapping.append([k,r['批次'],r['资源名称'],r['制作状态'],r['源稿位置'],overrides.get(k,specific[k.split('-')[0]]),join(seen[k]),a['校样'],a['候选文件'],a['对应切片（页#xywh）'],a['原说明']])
write(D/'coverage.csv','编号|批次|资源|原状态|源稿|优先取用或叠加|关联样本范围|原校样|B13原登记（以manifest筛选）|切片索引|原说明',mapping)
write(D/'font-sources.csv','文件|字符种类|B17缺少的字',[[a['file'],a['unique'],a['added']] for a in font['sources']])
write(D/'symbols.csv','符号|来源|建议',[[a['c'],join(a['files']),'单独图标或中文文本，动态内容回退系统字体'] for a in font['symbols']])
write(A/'pages.csv','样本|分组|页面|证据|工程入口|源位置|工程行为|设计方案|初始操作键|时序|处置|验收|画面',[[a['id'],a['group'],a['title'],'实拍与源码' if a['shot'] else '源码与校样',a['entry'],a['source'],a['actual'],a['design'],join(a['controls']),a['fx'],a['decision'],a['check'],a['preview']] for a in review['data']])
write(A/'decisions.csv','项目|实际|校样|处置|源位置',[[a['name'],a['actual'],a['design'],a['check'],a['source']] for a in review['globalDiff']])
write(A/'levels.csv','关|章|类型|主题|列数|带数|秒|目标分|列名|样本',[[a['id'],a['chapter'],a['mode'],a['topic'],a['cols'],a['lanes'],a['seconds'],a['goal'],join(a['labels']),'B18 练习' if a['practice'] else '开场'] for a in review['levels']])
summary=dict(tiers=Counter(x[0] for x in manifest),active=len(active),slots=len(slots),pages=len(set(x[3] for x in slots)),bytes=sum(x[5] for x in active),inputs=len(refs),reviewOnly=sum(not x[-1] for x in refs),peak=max(budget,key=lambda r:r[4])[:6],plans=len(plans),planPeak=max(x[6] for x in plans),before=font['before'],after=font['after'],icons=len(font['symbols']))
(D/'report.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
review.update(summary=summary,added=font['added'],materials=[dict(key=k,**v) for k,v in parts.items()])
(A/'data.js').write_text('const Review='+json.dumps(review,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print(summary)
