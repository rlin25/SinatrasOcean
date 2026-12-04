import csv, glob, os, re, json, math, collections, itertools, random
import numpy as np

SRC = '/tmp/claude-0/s/152803537997/scratchpad/roster/Mini_Playlists_Retuned'
OUT = '/tmp/claude-0/s/152803537997/scratchpad/ocean/ocean.json'
random.seed(7); np.random.seed(7)

# ---------- load ----------
rows = []
for f in sorted(glob.glob(SRC + '/*.csv')):
    b = os.path.basename(f)
    if b.startswith('_'):
        continue
    pl = b[:-4].replace('_', ' ')
    for r in csv.DictReader(open(f, encoding='utf-8')):
        r['_pl'] = pl
        rows.append(r)
playlists = sorted({r['_pl'] for r in rows})
pl_idx = {p: i for i, p in enumerate(playlists)}

def tags(r):
    return [x.strip() for x in (r['Genres'] or '').split(',') if x.strip()]

T = [tags(r) for r in rows]
cnt = collections.Counter(g for t in T for g in t)

# ---------- seas (hand-set top level) ----------
SEAS = [
 ('Bass & Dubstep', '#7b5cff', ['dubstep','riddim','deathstep','bass music','drumstep','dub','melodic bass','future bass','chillstep','edm trap','bassline','brazilian bass','glitch','trap']),
 ('Hardcore & Rave', '#ff3d81', ['hardcore','happy hardcore','speedcore','hardcore techno','frenchcore','hardstyle','j-dance','breakcore','gabber','nightcore','hypertechno','tekno','new rave','techengue','jersey club','hard house','melbourne bounce']),
 ('House & Techno', '#22c3e6', ['edm','bass house','tech house','techno','house','hard techno','big room','electro house','acid techno','g-house','slap house','french house','moombahton','electronic','electro','trance','eurodance','italo dance','big beat','uk garage','drum and bass','breakbeat','jungle','liquid funk','electronica','future house','progressive house','tribal house','stutter house','melodic techno','afro house','latin house','uk funky','psytrance','tropical house','melodic house','disco house','rally house','electroclash','synthwave','hip house','minimal techno','ebm','idm','trip hop','downtempo','ambient','vaporwave','acid house','deep house','organic house','afro tech','chicago house','funky house','progressive trance','nu disco']),
 ('Classical', '#e8c66a', ['classical','classical piano','concerto','chamber music','opera','orchestral','baroque','early music','impressionism','neoclassical','ballet','choral','minimalism','contemporary classical','classical crossover','lullaby','expressionism','medieval','gregorian chant','japanese classical','brass band']),
 ('Screen & Stage', '#f2994a', ['soundtrack','score','musicals','christmas','children\'s music','japanese vgm','comedy','sea shanties']),
 ('Anime & J-Music', '#ff8fb1', ['anime','j-pop','j-rock','vocaloid','visual kei','j-rap','city pop','kayōkyoku','j-r&b','anime rap','shibuya-kei','japanese indie']),
 ('K-Pop & Asian Pop', '#ff6fd8', ['k-pop','k-ballad','k-rap','k-rock','c-pop','mandopop','cantopop','chinese r&b','chinese hip hop','taiwanese pop','gufeng','indonesian r&b','indonesian hip hop','indonesian indie','indonesian jazz','opm','p-pop','pinoy indie','harana','chinese indie','chinese rock','taiwanese indie','marathi pop','bhajan','devotional','desi hip hop','hindi hip hop']),
 ('Hip Hop', '#f5d020', ['hip hop','rap','east coast hip hop','old school hip hop','alternative hip hop','underground hip hop','southern hip hop','jazz rap','west coast hip hop','horrorcore','experimental hip hop','hardcore hip hop','phonk','drift phonk','gangster rap','boom bap','g-funk','crunk','grime','uk grime','emo rap','melodic rap','christian hip hop','hyphy','cloud rap','uk drill','drill','country hip hop','lo-fi hip hop','rage rap','bounce','new orleans bounce','brazilian phonk','plunderphonics','norwegian hip hop','sexy drill','baltimore club']),
 ('Metal', '#d64545', ['metal','alternative metal','groove metal','heavy metal','rap metal','nu metal','progressive metal','sludge metal','stoner metal','metalcore','trap metal','thrash metal','doom metal','speed metal','glam metal','djent','industrial metal','death metal','deathcore','power metal','folk metal','symphonic metal','grindcore','melodic death metal']),
 ('Rock & Punk', '#ff7a45', ['rock','alternative rock','hard rock','stoner rock','emo','pop punk','classic rock','post-grunge','punk','garage rock','rap rock','grunge','blues rock','post-hardcore','screamo','glam rock','indie rock','psychedelic rock','soft rock','funk rock','industrial rock','skate punk','neo-psychedelic','rock and roll','christian alternative rock','art rock','hardcore punk','rockabilly','surf rock','christian rock','new wave','shoegaze','reggae rock','progressive rock','folk rock','southern rock','ska punk','psychobilly','acid rock','yacht rock','aor','riot grrrl','folk punk','industrial','noise music','drone','slowcore','jam band','darkwave','norsk rock','brazilian rock','latin rock','rock en español']),
 ('Jazz, Soul & Funk', '#2fbf71', ['jazz','big band','swing music','vocal jazz','hard bop','nu jazz','jazz pop','bebop','adult standards','jazz ballads','r&b','classic soul','soul','motown','retro soul','neo soul','funk','ragtime','electro swing','cool jazz','acid jazz','jazz funk','french jazz','alternative r&b','trap soul','jazz beats','latin jazz','disco','doo-wop','post-disco','quiet storm','new jack swing','boogie-woogie','philly soul','smooth jazz','free jazz','indie soul','indie jazz','northern soul','soul blues','blues','classic blues','modern blues','christian jazz','uk r&b','indie r&b','funk pop','brazilian jazz','lo-fi','lo-fi beats','chanson','variété française']),
 ('Pop, Indie & Folk', '#7fd1ff', ['pop','bedroom pop','soft pop','art pop','hyperpop','acoustic pop','folk pop','dream pop','indie','singer-songwriter','indie pop','indie folk','anti-folk','baroque pop','europop','dance pop','synthpop','french pop','norwegian pop','dansk pop','brazilian pop','country','classic country','alt country','acoustic country','americana','honky tonk','red dirt','bluegrass','folk','country rock','country christian','jangle pop','lo-fi indie','christian','christian pop','ccm','worship','hymns','christian folk','spoken word','experimental','avant-garde','space music','ballroom vogue','southern gothic']),
 ('Latin & World', '#00d4a0', ['reggaeton','latin','trap latino','urbano latino','latin pop','afrobeats','dancehall','brazilian funk','funk carioca','soca','reggae','roots reggae','ragga','ska','música mexicana','banda','corrido','corridos tumbados','norteño','mariachi','sad sierreño','bolero','tango','bossa nova','mpb','tecnobrega','afrobeat','afropop','afro r&b','afropiano','alté','mizrahi','latin hip hop','latin indie','latin alternative']),
]
sea_names = [s[0] for s in SEAS]
g2sea = {}
for i, (_, _, gs) in enumerate(SEAS):
    for g in gs:
        g2sea.setdefault(g, i)
# unmapped genres: assign by co-occurrence with mapped ones
co = collections.Counter()
for t in T:
    for a, b in itertools.permutations(set(t), 2):
        co[(a, b)] += 1
unm = [g for g in cnt if g not in g2sea]
for g in sorted(unm, key=lambda g: -cnt[g]):
    votes = collections.Counter()
    for h in cnt:
        if h in g2sea and co[(g, h)]:
            votes[g2sea[h]] += co[(g, h)]
    g2sea[g] = votes.most_common(1)[0][0] if votes else sea_names.index('Pop, Indie & Folk')

# ---------- synonyms + parents (within sea) ----------
alias = {}
for g in sorted(cnt, key=lambda g: -cnt[g]):
    if g in alias:
        continue
    for h in cnt:
        if h != g and h not in alias and g not in alias and cnt[h] <= cnt[g] and g2sea[h] == g2sea[g] \
           and co[(h, g)] / cnt[h] >= 0.8 and co[(g, h)] / cnt[g] >= 0.8:
            alias[h] = g
def canon(g):
    return alias.get(g, g)
T2 = [sorted(set(canon(g) for g in t)) for t in T]
C = collections.Counter(g for t in T2 for g in t)
co2 = collections.Counter()
for t in T2:
    for a, b in itertools.permutations(t, 2):
        co2[(a, b)] += 1
MIN = 8
parent = {}
for g in C:
    cands = [p for p in C if p != g and g2sea[p] == g2sea[g] and C[p] >= MIN and C[g] <= 0.7 * C[p] and co2[(g, p)] / C[g] >= 0.6]
    if cands:
        parent[g] = min(cands, key=lambda p: C[p])
def depth(g):
    d = 0
    while g in parent:
        g = parent[g]; d += 1
    return d
# pockets = canonical genres with >= MIN songs; small ones fold up to nearest pocket ancestor
pocket_genres = [g for g in C if C[g] >= MIN]
def pocket_of(g):
    while g is not None and C[g] < MIN:
        g = parent.get(g)
    return g

syn_names = collections.defaultdict(list)
for h, g in alias.items():
    syn_names[g].append(h)

# ---------- home pocket per track ----------
first_artist = [ (r['Artist Name(s)'] or '').split(';')[0].strip() for r in rows]
home = [None] * len(rows)   # canonical genre
for i, t in enumerate(T2):
    if not t:
        continue
    sv = collections.Counter(g2sea[g] for g in t)
    s = max(sv, key=lambda k: (sv[k], -k))
    cands = [pocket_of(g) for g in t if g2sea[g] == s]
    cands = [c for c in cands if c]
    if not cands:
        # all tags tiny with no pocket ancestor -> biggest root pocket in that sea
        roots = [g for g in pocket_genres if g2sea[g] == s and g not in parent]
        cands = [max(roots, key=lambda g: C[g])]
    home[i] = max(cands, key=lambda g: (depth(g), -C[g]))

# ---------- fill untagged ----------
FEATS = ['Energy', 'Valence', 'Danceability', 'Acousticness', 'Instrumentalness', 'Speechiness', 'Loudness', 'Tempo']
def fv(r):
    v = []
    for k in FEATS:
        try: v.append(float(r[k]))
        except: v.append(0.0)
    return v
X = np.array([fv(r) for r in rows])
X = (X - X.mean(0)) / (X.std(0) + 1e-9)
inferred = [0] * len(rows)
art_home = collections.defaultdict(collections.Counter)
for i, h in enumerate(home):
    if h:
        art_home[first_artist[i]][h] += 1
tagged = np.array([i for i, h in enumerate(home) if h])
KNOW = {k: v.split(' / ')[0] for k, v in json.load(open('/tmp/claude-0/s/152803537997/scratchpad/ocean/artist_genre.json', encoding='utf-8')).items()}
for i, h in enumerate(home):
    if h:
        continue
    inferred[i] = 1
    a = first_artist[i]
    if art_home[a]:
        home[i] = art_home[a].most_common(1)[0][0]
        continue
    kg = KNOW.get(a)
    if kg and kg in C and C[kg] >= MIN:
        home[i] = kg; inferred[i] = 3
        continue
    d = ((X[tagged] - X[i]) ** 2).sum(1)
    nn = tagged[np.argsort(d)[:15]]
    def root(h):
        while parent.get(h) and pocket_of(parent.get(h)):
            h = pocket_of(parent.get(h))
        return h
    v = collections.Counter(root(home[j]) for j in nn)
    home[i] = v.most_common(1)[0][0]
    inferred[i] = 2

sea_of = [g2sea[h] for h in home]

# crossovers: other seas a track touches
xseas = []
for i, t in enumerate(T2):
    xs = sorted({g2sea[g] for g in t} - {sea_of[i]})
    xseas.append(xs)

# ---------- layout seas by similarity (classical MDS) ----------
S = len(SEAS)
sea_count = collections.Counter(sea_of)
M = np.zeros((S, S))
for i in range(len(rows)):
    for x in xseas[i]:
        M[sea_of[i], x] += 1; M[x, sea_of[i]] += 1
sim = M / (np.sqrt(np.outer([sea_count[s] for s in range(S)], [sea_count[s] for s in range(S)])) + 1e-9)
D = 1.0 / (0.05 + sim * 6)
np.fill_diagonal(D, 0)
J = np.eye(S) - np.ones((S, S)) / S
B = -0.5 * J @ (D ** 2) @ J
w, V = np.linalg.eigh(B)
idx = np.argsort(w)[::-1][:2]
P = V[:, idx] * np.sqrt(np.maximum(w[idx], 1e-9))
sea_r = np.array([80 + 9 * math.sqrt(sea_count[s]) for s in range(S)])
# scale + relax so seas don't overlap
P = P / (np.abs(P).max() + 1e-9) * 900
for _ in range(400):
    moved = False
    for a in range(S):
        for b in range(a + 1, S):
            d = P[b] - P[a]; L = np.linalg.norm(d) + 1e-9
            need = sea_r[a] + sea_r[b] + 160
            if L < need:
                push = (need - L) / 2 * d / L
                P[a] -= push; P[b] += push; moved = True
    P -= P.mean(0)
    if not moved:
        break

GEN_EN = {'variété française':'french variety','música mexicana':'mexican music','kayōkyoku':'kayokyoku (showa-era japanese pop)','mpb':'brazilian popular music','alté':'alte (nigerian alternative)','rock en español':'spanish-language rock','chanson':'french chanson','norteño':'norteno','sad sierreño':'sad sierreno','corridos tumbados':'corridos tumbados','opm':'filipino pop','harana':'filipino serenade','gufeng':'chinese traditional-style pop','techengue':'techengue (colombian dance)','tecnobrega':'tecnobrega (brazilian dance)','dansk pop':'danish pop','norsk rock':'norwegian rock','marathi pop':'marathi pop','bhajan':'bhajan (hindu devotional)','mizrahi':'mizrahi (israeli pop)'}
def gen_en(x):
    return GEN_EN.get(x, x)
# ---------- pockets: hierarchy positions ----------
pockets = []   # dicts
pid = {}
def pp(g):
    p = parent.get(g)
    return pocket_of(p) if p else None
def kids(g):
    return sorted([c for c in pocket_genres if pp(c) == g], key=lambda c: -C[c])
members = collections.defaultdict(list)
for i, h in enumerate(home):
    members[h].append(i)
def subtotal(g):
    return len(members[g]) + sum(subtotal(k) for k in kids(g))
LAYER = 150
def prad(g):
    return 10 + 7.5 * math.sqrt(subtotal(g))
def place(g, cx, cz, top_y, rad, sea, par, d):
    i = len(pockets)
    pid[g] = i
    label = g if not syn_names[g] else g + ' / ' + ' / '.join(sorted(syn_names[g])[:2])
    label = ' / '.join(gen_en(x) for x in label.split(' / '))
    pockets.append(dict(n=label, s=sea, p=par, d=d, x=round(cx, 1), y=round(top_y, 1), z=round(cz, 1), r=round(rad, 1), c=subtotal(g), own=len(members[g])))
    ks = [k for k in kids(g) if subtotal(k) > 0]
    ang = random.random() * math.tau
    for j, k in enumerate(ks):
        kr = prad(k)
        dist = rad * 0.35 + kr * 0.6
        a = ang + j * math.tau / max(1, len(ks))
        place(k, cx + math.cos(a) * dist, cz + math.sin(a) * dist, top_y - LAYER, kr, sea, i, d + 1)
def pack(rads):
    # greedy spiral circle packing around origin
    out = []
    for r in rads:
        t = 0.0
        while True:
            rr = 2.2 * t; x, z = math.cos(t) * rr, math.sin(t) * rr
            if all(math.hypot(x - ox, z - oz) >= r + orr + 12 for ox, oz, orr in out):
                out.append((x, z, r)); break
            t += 0.05
    return out
sea_roots = {}
for s in range(S):
    roots = sorted([g for g in pocket_genres if g2sea[g] == s and pp(g) is None and subtotal(g) > 0], key=lambda g: -subtotal(g))
    sea_roots[s] = (roots, pack([prad(g) for g in roots]))
    sea_r[s] = max(math.hypot(x, z) + r for x, z, r in sea_roots[s][1]) + 30
# re-relax sea centers with real radii
for _ in range(600):
    moved = False
    for a_ in range(S):
        for b_ in range(a_ + 1, S):
            dv = P[b_] - P[a_]; L = np.linalg.norm(dv) + 1e-9
            need = sea_r[a_] + sea_r[b_] + 220
            if L < need:
                push = (need - L) / 2 * dv / L; P[a_] -= push; P[b_] += push; moved = True
    P -= P.mean(0)
    if not moved: break
for s in range(S):
    roots, layout = sea_roots[s]
    for g, (x, z, r) in zip(roots, layout):
        place(g, P[s, 0] + x, P[s, 1] + z, -60, r, s, -1, 0)

# ---------- song positions: artist schools within pocket ----------
pos = np.zeros((len(rows), 3))
energy = np.array([float(r['Energy'] or 0) for r in rows])
valence = np.array([float(r['Valence'] or 0) for r in rows])
for g, mem in list(members.items()):
    if not mem: continue
    pk = pockets[pid[g]]
    by_art = collections.defaultdict(list)
    for i in mem:
        by_art[first_artist[i]].append(i)
    arts = sorted(by_art, key=lambda a: -len(by_art[a]))
    golden = math.pi * (3 - math.sqrt(5))
    R = pk['r']
    for k, a in enumerate(arts):
        rr = R * 0.9 * math.sqrt((k + 0.5) / len(arts))
        ang = k * golden + random.random() * 0.3
        ax, az = pk['x'] + math.cos(ang) * rr, pk['z'] + math.sin(ang) * rr
        sr = 3 + 3.0 * math.sqrt(len(by_art[a]))
        for i in by_art[a]:
            t = random.random() * math.tau; q = sr * math.sqrt(random.random())
            y = pk['y'] - (1 - energy[i]) * (LAYER * 0.8) + random.uniform(-4, 4)
            pos[i] = (ax + math.cos(t) * q, y, az + math.sin(t) * q)

# ---------- English display text ----------
EN = json.load(open('/tmp/claude-0/s/152803537997/scratchpad/ocean/english.json', encoding='utf-8'))
def en(x):
    return EN.get(x, x)
def en_artists(x):
    return ', '.join(en(a.strip()) for a in (x or '').split(';'))
# ---------- emit ----------
def track_id(r):
    return (r['Track URI'] or '').split(':')[-1]
data = dict(
    seas=[dict(n=SEAS[s][0], tint=SEAS[s][1], x=round(float(P[s, 0]), 1), z=round(float(P[s, 1]), 1), r=round(float(sea_r[s]), 1), c=sea_count[s]) for s in range(S)],
    pockets=[{k: v for k, v in p.items()} for p in pockets],
    playlists=playlists,
    plid=[json.load(open('/tmp/claude-0/s/152803537997/scratchpad/ocean/plids.json',encoding='utf-8')).get(p_, '') for p_ in playlists],
    koans=[json.load(open('/tmp/claude-0/s/152803537997/scratchpad/ocean/koans.json',encoding='utf-8')).get(p_, '') for p_ in playlists],
    songs=dict(
        id=[track_id(r) for r in rows],
        t=[en(r['Track Name']) for r in rows],
        a=[en_artists(r['Artist Name(s)']) for r in rows],
        al=[en(r['Album Name']) for r in rows],
        g=[', '.join(gen_en(x) for x in T[i]) for i in range(len(rows))],
        pk=[pid[home[i]] for i in range(len(rows))],
        inf=inferred,
        e=[int(round(x * 100)) for x in energy],
        v=[int(round(x * 100)) for x in valence],
        bpm=[int(round(float(r['Tempo'] or 0))) for r in rows],
        dn=[int(round(float(r['Danceability'] or 0)*100)) for r in rows],
        ac=[int(round(float(r['Acousticness'] or 0)*100)) for r in rows],
        sp=[int(round(min(1,float(r['Speechiness'] or 0)*2.5)*100)) for r in rows],
        ins=[int(round(float(r['Instrumentalness'] or 0)*100)) for r in rows],
        ld=[int(round(min(1,max(0,(float(r['Loudness'] or -30)+30)/28))*100)) for r in rows],
        pl=[pl_idx[r['_pl']] for r in rows],
        xs=xseas,
        p=[[round(float(c), 1) for c in pos[i]] for i in range(len(rows))],
    ),
)
json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('songs', len(rows), 'inferred', sum(inferred), 'pockets', len(pockets), 'seas', S)
print('pocket depth', collections.Counter(p['d'] for p in pockets))
for s in range(S):
    print(f"{SEAS[s][0]:22s} songs={sea_count[s]:5d} pockets={sum(1 for p in pockets if p['s']==s):3d} at ({P[s,0]:.0f},{P[s,1]:.0f}) r={sea_r[s]:.0f}")
print('size KB', os.path.getsize(OUT) // 1024)
print('unmapped genres auto-assigned', len(unm))
