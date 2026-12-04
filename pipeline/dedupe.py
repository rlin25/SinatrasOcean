"""Merge songs that are the same recording (same ISRC, or same title and first artist) in ocean.json.
Each recording keeps one point, the copy Spotify rates most popular; its playlists are combined, so every playlist lists each song once.
Usage: python3 pipeline/dedupe.py ocean.json path/to/exportify_csv_folder"""
import json, csv, glob, os, sys, collections
src, csv_dir = sys.argv[1], sys.argv[2]
o = json.load(open(src, encoding='utf-8')); S = o['songs']; N = len(S['id'])
isrc = {}; pop = {}
for f in glob.glob(os.path.join(csv_dir, '*.csv')):
    if os.path.basename(f).startswith('_'): continue
    for r in csv.DictReader(open(f, encoding='utf-8')): 
        tid = (r['Track URI'] or '').split(':')[-1]; isrc[tid] = (r['ISRC'] or '').strip()
        try: pop[tid] = max(pop.get(tid, -1), int(r.get('Popularity') or -1))
        except ValueError: pass
def key(i):
    k = isrc.get(S['id'][i])
    return ('isrc', k) if k else ('name', S['t'][i].strip().lower(), S['a'][i].split(',')[0].strip().lower())
# the copy Spotify rates most popular stands for the recording (first one on a tie)
groups = collections.OrderedDict()
for i in range(N): groups.setdefault(key(i), []).append(i)
keep = []; pls = collections.defaultdict(list)
for k, idx in groups.items():
    best = max(idx, key=lambda i: (pop.get(S['id'][i], -1), -i)); keep.append(best)
    for i in idx:
        p = S['pl'][i]; plist = p if isinstance(p, list) else ([p] if p is not None and p >= 0 else [])
        for q in plist:
            if q not in pls[best]: pls[best].append(q)
keep.sort()
for name, arr in list(S.items()):
    if name == 'pl': S['pl'] = [sorted(pls[i]) for i in keep]
    elif isinstance(arr, list) and len(arr) == N: S[name] = [arr[i] for i in keep]
# recount pockets and seas
P = o['pockets']; own = collections.Counter(S['pk']); kids = collections.defaultdict(list)
for i, p in enumerate(P):
    if p['p'] >= 0: kids[p['p']].append(i)
def sub(i): return own[i] + sum(sub(k) for k in kids[i])
for i, p in enumerate(P): p['own'] = own[i]; p['c'] = sub(i)
sc = collections.Counter(P[k]['s'] for k in S['pk'])
for s, q in enumerate(o['seas']): q['c'] = sc[s]
json.dump(o, open(src, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('songs', N, '->', len(keep))
