"""Merge songs that are the same recording (same ISRC, or same title and first artist) in ocean.json.
Each recording keeps one point; its playlists are combined, so every playlist lists each song once.
Usage: python3 pipeline/dedupe.py ocean.json path/to/exportify_csv_folder"""
import json, csv, glob, os, sys, collections
src, csv_dir = sys.argv[1], sys.argv[2]
o = json.load(open(src, encoding='utf-8')); S = o['songs']; N = len(S['id'])
isrc = {}
for f in glob.glob(os.path.join(csv_dir, '*.csv')):
    if os.path.basename(f).startswith('_'): continue
    for r in csv.DictReader(open(f, encoding='utf-8')): isrc[(r['Track URI'] or '').split(':')[-1]] = (r['ISRC'] or '').strip()
def key(i):
    k = isrc.get(S['id'][i])
    return ('isrc', k) if k else ('name', S['t'][i].strip().lower(), S['a'][i].split(',')[0].strip().lower())
first = {}; keep = []; pls = collections.defaultdict(list)
for i in range(N):
    k = key(i); p = S['pl'][i]; plist = p if isinstance(p, list) else ([p] if p is not None and p >= 0 else [])
    if k not in first: first[k] = i; keep.append(i)
    for q in plist:
        if q not in pls[first[k]]: pls[first[k]].append(q)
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
