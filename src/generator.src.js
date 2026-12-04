/* Sinatra's Ocean: turns an Exportify export (CSV files) into an ocean.
   Runs in a Web Worker in the browser, or under Node for testing (module.exports.build).
   A port of the Python pipeline that built Sinatra's Ocean. */
const TABLES = __TABLES__;

/* ---------- small utilities ---------- */
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function hashStr(s){ let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function counter(){ return new Map(); }
function inc(m,k,v=1){ m.set(k,(m.get(k)||0)+v); }
function mostCommon(m){ let best=null,bv=-Infinity; for(const [k,v] of m) if(v>bv){ bv=v; best=k; } return best; }
const TAU=Math.PI*2;

/* RFC 4180 CSV parser */
function parseCSV(text){
  if(text.charCodeAt(0)===0xFEFF) text=text.slice(1);
  const rows=[]; let row=[], f='', q=false;
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; }
    else if(c==='"') q=true;
    else if(c===','){ row.push(f); f=''; }
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(f); f=''; if(row.length>1||row[0]!=='') rows.push(row); row=[]; }
    else f+=c; }
  if(f!==''||row.length){ row.push(f); rows.push(row); }
  if(!rows.length) return [];
  const head=rows[0].map(h=>h.trim());
  return rows.slice(1).map(r=>{ const o={}; head.forEach((h,i)=>o[h]=r[i]!==undefined?r[i]:''); return o; });
}

/* symmetric eigen-decomposition (Jacobi), small matrices only */
function jacobiEigen(A){ const n=A.length; const a=A.map(r=>r.slice()); const V=a.map((_,i)=>a.map((_,j)=>i===j?1:0));
  for(let sweep=0;sweep<100;sweep++){ let off=0; for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) off+=a[i][j]*a[i][j]; if(off<1e-12) break;
    for(let p=0;p<n;p++) for(let q=p+1;q<n;q++){ if(Math.abs(a[p][q])<1e-15) continue;
      const th=(a[q][q]-a[p][p])/(2*a[p][q]); const t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)); const c=1/Math.sqrt(t*t+1), s=t*c;
      for(let k=0;k<n;k++){ const akp=a[k][p], akq=a[k][q]; a[k][p]=c*akp-s*akq; a[k][q]=s*akp+c*akq; }
      for(let k=0;k<n;k++){ const apk=a[p][k], aqk=a[q][k]; a[p][k]=c*apk-s*aqk; a[q][k]=s*apk+c*aqk; }
      for(let k=0;k<n;k++){ const vkp=V[k][p], vkq=V[k][q]; V[k][p]=c*vkp-s*vkq; V[k][q]=s*vkp+c*vkq; } } }
  return {w:a.map((r,i)=>r[i]), V}; }

/* ---------- genre → sea ---------- */
const SEA_DEFS=TABLES.seas;                       /* [{n, g:[genres]}] — the 13 seas of Sinatra's Ocean */
const EXACT=new Map(); SEA_DEFS.forEach((s,i)=>s.g.forEach(g=>{ if(!EXACT.has(g)) EXACT.set(g,i); }));
const SI=Object.fromEntries(SEA_DEFS.map((s,i)=>[s.n,i]));
/* keyword rules for genres the exact table doesn't know, most specific first */
const RULES=[
  [/\b(j-|japanese|anime|vocaloid|visual kei|kayo|enka|city pop|shibuya)/, 'Anime & J-Music'],
  [/\b(k-|korean|c-pop|mandopop|cantopop|chinese|taiwan|hong kong|thai|vietnam|v-pop|t-pop|indonesia|malay|filipino|pinoy|opm|p-pop|bollywood|filmi|desi|hindi|punjabi|bhangra|tamil|telugu|kannada|malayalam|bengali|marathi|urdu|pakistani|nepali|sinhala)/, 'K-Pop & Asian Pop'],
  [/(latin|reggaeton|cumbia|salsa|bachata|merengue|samba|pagode|forr|sertanejo|axé|bossa|tango|mexican|mexicana|corrido|banda|ranchera|norte|grupera|afro|amapiano|highlife|naija|bongo|kuduro|kizomba|zouk|reggae|dancehall|soca|calypso|fado|flamenco|rumba|arabic|arab|khaleeji|rai\b|turkish|persian|kurdish|greek|balkan|klezmer|celtic|irish|polka|african|brazil|portug|world|israeli|mizrahi|gnawa|mbalax|soukous|kwaito|gqom)/, 'Latin & World'],
  [/(dubstep|riddim|bass music|future bass|wave\b|glitch|wonky|drumstep|chillstep|brostep)/, 'Bass & Dubstep'],
  [/(hardstyle|hardcore|gabber|frenchcore|speedcore|rave|breakcore|nightcore|jersey club|uptempo|terrorcore|happy hard)/, 'Hardcore & Rave'],
  [/(metal|grind|djent|deathcore|core$|doom|sludge|thrash|black ambient)/, 'Metal'],
  [/(hip hop|hip-hop|rap|drill|grime|phonk|trap|boom bap|bounce|crunk|hyphy|g-funk)/, 'Hip Hop'],
  [/(house|techno|trance|edm|electro|garage|drum and bass|dnb|jungle|breakbeat|ambient|downtempo|synthwave|idm|dance\b|club|disco house|eurobeat|chillwave|vaporwave|lo-fi house|footwork|minimal)/, 'House & Techno'],
  [/(classical|orchestr|baroque|opera|piano|choral|choir|chamber|symphon|romantic|string quartet|minimalis|composer|early music|renaissance|medieval|chant)/, 'Classical'],
  [/(soundtrack|score|musical|broadway|video game|vgm|disney|show tunes|children|kids|christmas|holiday|comedy|cabaret|theme)/, 'Screen & Stage'],
  [/(jazz|soul|funk|r&b|rnb|blues|swing|motown|disco|gospel|doo-wop|lounge|exotica|crooner|standards|bebop|chanson)/, 'Jazz, Soul & Funk'],
  [/(rock|punk|grunge|emo|shoegaze|post-|psych|surf|goth|industrial|noise|new wave|mod\b|britpop|krautrock|math)/, 'Rock & Punk'],
  [/(pop|indie|folk|country|singer|songwriter|acoustic|americana|bluegrass|worship|christian|ccm|cantautor|schlager|chanson|ballad|bedroom)/, 'Pop, Indie & Folk'],
];
function ruleSea(g){ for(const [re,n] of RULES) if(re.test(g)) return SI[n]; return -1; }
function genEn(x){ return TABLES.genEn[x]||x; }
function en(x){ return TABLES.en[x]||x; }
function titleCase(s){ return s.replace(/(^|[\s\-\/(])([a-zà-ÿ])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\bAnd\b/g,'&').replace(/\bR&b\b/g,'R&B').replace(/\bEdm\b/g,'EDM').replace(/\bUk\b/g,'UK').replace(/\bLo-Fi\b/g,'Lo-fi'); }

/* ---------- main ---------- */
function build(files, progress=()=>{}){
  const t0=Date.now();
  /* 1. read the Liked Songs export (one Exportify CSV). If several files arrive, use the liked-songs one. */
  progress('read',0);
  const isLiked=n=>/liked|saved/i.test(n);
  let pickFile=files.length===1?files[0]:files.find(f=>isLiked(f.name));
  if(!pickFile) throw new Error('Drop just your Liked Songs export (one CSV file from Exportify).');
  const byKey=new Map(); const rows=[];
  for(const r of parseCSV(pickFile.text)){
    if(!('Track Name' in r)) break;
    const uri=(r['Track URI']||'').trim(); const isrc=(r['ISRC']||'').trim();
    if(uri && !uri.startsWith('spotify:track:')) continue;             /* skip local files, episodes */
    const key=isrc||uri||(r['Track Name']+'|'+r['Artist Name(s)']);
    if(byKey.has(key)||(uri&&byKey.has(uri))) continue;
    byKey.set(key,rows.length); if(uri) byKey.set(uri,rows.length); rows.push(r);
  }
  const N=rows.length;
  if(N<20) throw new Error(N?`Only ${N} songs found. An ocean needs at least 20.`:'No songs found. Make sure these are Exportify CSV files.');
  if(N>20000) throw new Error(`This library has ${N.toLocaleString()} songs. The limit is 20,000.`);
  if(!('Energy' in rows[0])||!('Genres' in rows[0])) throw new Error('These files are missing the Genres and Energy columns. Export them from exportify.net (not Spotify’s own data download).');
  const rng=mulberry32(hashStr(rows.map(r=>r['Track URI']).sort().join('')));
  const ru=(a,b)=>a+(b-a)*rng();

  /* 2. genres and seas */
  progress('genres',.1);
  const T=rows.map(r=>[...new Set((r['Genres']||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))]);
  const cnt=counter(); T.forEach(t=>t.forEach(g=>inc(cnt,g)));
  const co=counter(); const ck=(a,b)=>a+'\u0001'+b;
  T.forEach(t=>{ for(const a of t) for(const b of t) if(a!==b) inc(co,ck(a,b)); });
  const coget=(a,b)=>co.get(ck(a,b))||0;
  const g2sea=new Map();
  for(const g of cnt.keys()){ if(EXACT.has(g)) g2sea.set(g,EXACT.get(g)); }
  const unmapped=[...cnt.keys()].filter(g=>!g2sea.has(g)).sort((a,b)=>cnt.get(b)-cnt.get(a));
  for(const g of unmapped){ const r=ruleSea(g); if(r>=0) g2sea.set(g,r); }
  for(const g of unmapped){ if(g2sea.has(g)) continue; const votes=counter();
    for(const h of cnt.keys()) if(g2sea.has(h)){ const c=coget(g,h); if(c) inc(votes,g2sea.get(h),c); }
    g2sea.set(g, votes.size?mostCommon(votes):SI['Pop, Indie & Folk']); }

  /* 3. synonyms, parents, pockets */
  progress('pockets',.25);
  const byCnt=[...cnt.keys()].sort((a,b)=>cnt.get(b)-cnt.get(a));
  const alias=new Map();
  for(const g of byCnt){ if(alias.has(g)) continue;
    for(const h of byCnt){ if(h===g||alias.has(h)||alias.has(g)) continue;
      if(cnt.get(h)<=cnt.get(g) && g2sea.get(h)===g2sea.get(g) && coget(h,g)/cnt.get(h)>=.8 && coget(g,h)/cnt.get(g)>=.8) alias.set(h,g); } }
  const canon=g=>alias.get(g)||g;
  const T2=T.map(t=>[...new Set(t.map(canon))].sort());
  const C=counter(); T2.forEach(t=>t.forEach(g=>inc(C,g)));
  const co2=counter(); T2.forEach(t=>{ for(const a of t) for(const b of t) if(a!==b) inc(co2,ck(a,b)); });
  const co2get=(a,b)=>co2.get(ck(a,b))||0;
  const MIN=Math.max(5,Math.min(12,Math.round(N/900)+3));
  const Cg=g=>C.get(g)||0;
  const parent=new Map();
  const gl=[...C.keys()];
  for(const g of gl){ let best=null;
    for(const p of gl){ if(p===g||g2sea.get(p)!==g2sea.get(g)||Cg(p)<MIN||Cg(g)>.7*Cg(p)||co2get(g,p)/Cg(g)<.6) continue;
      if(best===null||Cg(p)<Cg(best)) best=p; }
    if(best!==null) parent.set(g,best); }
  const depth=g=>{ let d=0; const seen=new Set(); while(parent.has(g)&&!seen.has(g)){ seen.add(g); g=parent.get(g); d++; } return d; };
  const pocketGenres=gl.filter(g=>Cg(g)>=MIN);
  const pocketOf=g=>{ const seen=new Set(); while(g!=null && Cg(g)<MIN && !seen.has(g)){ seen.add(g); g=parent.get(g); } return g!=null&&Cg(g)>=MIN?g:null; };
  const syn=new Map(); for(const [h,g] of alias){ if(!syn.has(g)) syn.set(g,[]); syn.get(g).push(h); }

  /* 4. each song's home pocket */
  const firstArtist=rows.map(r=>(r['Artist Name(s)']||'').split(/;|, (?=[A-Z])/)[0].trim());
  const home=new Array(N).fill(null);
  T2.forEach((t,i)=>{ if(!t.length) return; const sv=counter(); t.forEach(g=>inc(sv,g2sea.get(g)));
    let s=null,sb=-1; for(const [k,v] of sv) if(v>sb||(v===sb&&k<s)){ sb=v; s=k; }
    let cands=t.filter(g=>g2sea.get(g)===s).map(pocketOf).filter(Boolean);
    if(!cands.length){ const roots=pocketGenres.filter(g=>g2sea.get(g)===s&&!parent.has(g)); if(roots.length) cands=[roots.reduce((a,b)=>Cg(a)>=Cg(b)?a:b)]; }
    if(!cands.length){ /* a sea with no pocket big enough: make the biggest tag a pocket */ const g=t.filter(g=>g2sea.get(g)===s).reduce((a,b)=>Cg(a)>=Cg(b)?a:b); if(!pocketGenres.includes(g)) pocketGenres.push(g); C.set(g,Math.max(Cg(g),MIN)); cands=[g]; }
    home[i]=cands.reduce((a,b)=>{ const da=depth(a),db=depth(b); return da>db||(da===db&&Cg(a)<=Cg(b))?a:b; }); });

  /* 5. songs with no genre: same artist, then known artists, then nearest by sound */
  progress('infer',.4);
  const FEATS=['Energy','Valence','Danceability','Acousticness','Instrumentalness','Speechiness','Loudness','Tempo'];
  const X=rows.map(r=>FEATS.map(k=>{ const v=parseFloat(r[k]); return isFinite(v)?v:0; }));
  const mu=FEATS.map((_,j)=>X.reduce((s,x)=>s+x[j],0)/N), sd=FEATS.map((_,j)=>Math.sqrt(X.reduce((s,x)=>s+(x[j]-mu[j])**2,0)/N)+1e-9);
  const Xn=X.map(x=>x.map((v,j)=>(v-mu[j])/sd[j]));
  const inferred=new Array(N).fill(0);
  const artHome=new Map(); home.forEach((h,i)=>{ if(!h) return; const a=firstArtist[i]; if(!artHome.has(a)) artHome.set(a,counter()); inc(artHome.get(a),h); });
  const tagged=[]; home.forEach((h,i)=>{ if(h) tagged.push(i); });
  const rootOf=h=>{ let g=h; const seen=new Set(); while(parent.get(g)&&pocketOf(parent.get(g))&&!seen.has(g)){ seen.add(g); g=pocketOf(parent.get(g)); } return g; };
  if(!tagged.length) throw new Error('None of these songs have genres. Exportify adds genres when its “Genres” option is on.');
  for(let i=0;i<N;i++){ if(home[i]) continue; inferred[i]=1; const a=firstArtist[i];
    if(artHome.has(a)){ home[i]=mostCommon(artHome.get(a)); continue; }
    const kg=TABLES.know[a]; if(kg && Cg(kg)>=MIN && pocketGenres.includes(kg)){ home[i]=kg; inferred[i]=3; continue; }
    const d=[]; for(const j of tagged){ let s=0; const xi=Xn[i], xj=Xn[j]; for(let k=0;k<xi.length;k++){ const e=xi[k]-xj[k]; s+=e*e; } d.push([s,j]); }
    d.sort((p,q)=>p[0]-q[0]); const v=counter(); d.slice(0,15).forEach(([,j])=>inc(v,rootOf(home[j]))); home[i]=mostCommon(v); inferred[i]=2; }

  /* 6. seas: split a dominant sea into its biggest genres, merge tiny ones into "Other shores" */
  progress('seas',.55);
  let seaDefs=SEA_DEFS.map(s=>({n:s.n}));
  const pocketSea=new Map(); pocketGenres.forEach(g=>pocketSea.set(g,g2sea.get(g)));
  const pp=g=>{ const p=parent.get(g); return p?pocketOf(p):null; };
  const members=new Map(); home.forEach((h,i)=>{ if(!members.has(h)) members.set(h,[]); members.get(h).push(i); });
  const kidsMap=new Map(); pocketGenres.forEach(g=>{ const p=pp(g); if(p&&p!==g){ if(!kidsMap.has(p)) kidsMap.set(p,[]); kidsMap.get(p).push(g); } });
  const kids=g=>(kidsMap.get(g)||[]).slice().sort((a,b)=>Cg(b)-Cg(a));
  const subMemo=new Map();
  const subtotal=g=>{ if(subMemo.has(g)) return subMemo.get(g); subMemo.set(g,0); const v=(members.get(g)||[]).length+kids(g).reduce((s,k)=>s+subtotal(k),0); subMemo.set(g,v); return v; };
  const seaCountOf=()=>{ const c=new Array(seaDefs.length).fill(0); home.forEach(h=>c[pocketSea.get(h)]++); return c; };
  let sc=seaCountOf();
  const big=sc.map((c,s)=>[c,s]).filter(([c])=>c>.4*N&&N>=300);
  for(const [count,s] of big){
    let cands=pocketGenres.filter(g=>pocketSea.get(g)===s&&!pp(g)).map(g=>({g,n:subtotal(g)}));
    for(let guard=0;guard<4;guard++){ cands.sort((a,b)=>b.n-a.n); const top=cands[0]; if(!top||top.n<.6*count||!kids(top.g).length) break;
      cands=cands.slice(1).concat(kids(top.g).map(k=>({g:k,n:subtotal(k)})), [{g:top.g,n:(members.get(top.g)||[]).length,own:true}]); }
    cands.sort((a,b)=>b.n-a.n);
    const pick=cands.filter(c=>!c.own&&c.n>=.12*count).slice(0,4);
    if(pick.length<2) continue;
    pick.slice(1).forEach(c=>{ const ns=seaDefs.length;   /* the biggest piece keeps the original sea */ seaDefs.push({n:titleCase(genEn(c.g)),from:s});
      const stack=[c.g]; while(stack.length){ const g=stack.pop(); pocketSea.set(g,ns); kids(g).forEach(k=>stack.push(k)); }
      parent.delete(c.g); kidsMap.forEach(arr=>{ const k=arr.indexOf(c.g); if(k>=0) arr.splice(k,1); }); });
  }
  subMemo.clear(); sc=seaCountOf();
  const small=Math.max(12,Math.round(N*.008));
  const tiny=sc.map((c,s)=>[c,s]).filter(([c])=>c>0&&c<small).map(([,s])=>s);
  if(tiny.length>=2){ const ns=seaDefs.length; seaDefs.push({n:'Other shores'}); pocketGenres.forEach(g=>{ if(tiny.includes(pocketSea.get(g))) pocketSea.set(g,ns); }); }
  sc=seaCountOf();
  /* keep only seas with songs, renumber */
  const keep=sc.map((c,s)=>c>0?s:-1).filter(s=>s>=0); const remap=new Map(keep.map((s,i)=>[s,i]));
  seaDefs=keep.map(s=>seaDefs[s]); pocketGenres.forEach(g=>pocketSea.set(g,remap.has(pocketSea.get(g))?remap.get(pocketSea.get(g)):null));
  const S=seaDefs.length;
  const seaOf=home.map(h=>pocketSea.get(h));
  const seaCount=new Array(S).fill(0); seaOf.forEach(s=>seaCount[s]++);
  /* which sea each genre tag belongs to now (through its pocket if it has one) */
  const tagSea=g=>{ const p=pocketOf(g); if(p&&pocketSea.get(p)!=null) return pocketSea.get(p); const o=g2sea.get(g); for(let s=0;s<S;s++) if(seaDefs[s].n===SEA_DEFS[o].n) return s; return null; };
  const xseas=T2.map((t,i)=>[...new Set(t.map(tagSea).filter(s=>s!=null&&s!==seaOf[i]))].sort((a,b)=>a-b));

  /* 7. lay the seas out by how much they share (classical MDS), then push apart */
  progress('layout',.65);
  const M=[...Array(S)].map(()=>new Array(S).fill(0));
  xseas.forEach((xs,i)=>xs.forEach(x=>{ M[seaOf[i]][x]++; M[x][seaOf[i]]++; }));
  const Dm=M.map((r,a)=>r.map((v,b)=>a===b?0:1/(.05+v/(Math.sqrt(seaCount[a]*seaCount[b])+1e-9)*6)));
  let P;
  if(S>=3){ const J=(i,j)=>(i===j?1:0)-1/S; const D2=Dm.map(r=>r.map(v=>v*v));
    const B=[...Array(S)].map((_,i)=>[...Array(S)].map((_,j)=>{ let s=0; for(let k=0;k<S;k++) for(let l=0;l<S;l++) s+=J(i,k)*D2[k][l]*J(l,j); return -.5*s; }));
    const {w,V}=jacobiEigen(B); const idx=w.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1]);
    P=[...Array(S)].map((_,i)=>idx.map(k=>V[i][k]*Math.sqrt(Math.max(w[k],1e-9)))); }
  else P=[...Array(S)].map((_,i)=>[i*2-1,0]);
  const mx=Math.max(...P.flat().map(Math.abs))+1e-9; P=P.map(p=>[p[0]/mx*900+ru(-1,1),p[1]/mx*900+ru(-1,1)]);

  /* 8. pockets: circle-pack each sea's root genres, nest children below */
  progress('pockets2',.72);
  const LAYER=150;
  const prad=g=>10+7.5*Math.sqrt(subtotal(g));
  const pack=rads=>{ const out=[]; for(const r of rads){ let t=0; for(;;){ const rr=2.2*t, x=Math.cos(t)*rr, z=Math.sin(t)*rr; if(out.every(([ox,oz,or])=>Math.hypot(x-ox,z-oz)>=r+or+12)){ out.push([x,z,r]); break; } t+=.05; } } return out; };
  const seaR=new Array(S).fill(100), seaRoots=[];
  for(let s=0;s<S;s++){ const roots=pocketGenres.filter(g=>pocketSea.get(g)===s&&!pp(g)&&subtotal(g)>0).sort((a,b)=>subtotal(b)-subtotal(a));
    const lay=pack(roots.map(prad)); seaRoots.push([roots,lay]); seaR[s]=Math.max(60,...lay.map(([x,z,r])=>Math.hypot(x,z)+r))+30; }
  for(let it=0;it<600;it++){ let moved=false;
    for(let a=0;a<S;a++) for(let b=a+1;b<S;b++){ const dx=P[b][0]-P[a][0], dz=P[b][1]-P[a][1]; const L=Math.hypot(dx,dz)+1e-9; const need=seaR[a]+seaR[b]+220;
      if(L<need){ const k=(need-L)/2/L; P[a][0]-=dx*k; P[a][1]-=dz*k; P[b][0]+=dx*k; P[b][1]+=dz*k; moved=true; } }
    const cx=P.reduce((s,p)=>s+p[0],0)/S, cz=P.reduce((s,p)=>s+p[1],0)/S; P.forEach(p=>{ p[0]-=cx; p[1]-=cz; }); if(!moved) break; }
  const pockets=[], pid=new Map();
  const label=g=>{ const ss=(syn.get(g)||[]).slice().sort().slice(0,2); return [g,...ss].map(genEn).join(' / '); };
  const place=(g,cx,cz,topY,rad,sea,par,d)=>{ const i=pockets.length; pid.set(g,i);
    pockets.push({n:label(g),s:sea,p:par,d,x:+cx.toFixed(1),y:+topY.toFixed(1),z:+cz.toFixed(1),r:+rad.toFixed(1),c:subtotal(g),own:(members.get(g)||[]).length});
    const ks=kids(g).filter(k=>subtotal(k)>0&&pocketSea.get(k)===sea); const ang=rng()*TAU;
    ks.forEach((k,j)=>{ const kr=prad(k), dist=rad*.35+kr*.6, a=ang+j*TAU/Math.max(1,ks.length); place(k,cx+Math.cos(a)*dist,cz+Math.sin(a)*dist,topY-LAYER,kr,sea,i,d+1); }); };
  for(let s=0;s<S;s++){ const [roots,lay]=seaRoots[s]; roots.forEach((g,k)=>place(g,P[s][0]+lay[k][0],P[s][1]+lay[k][1],-60,lay[k][2],s,-1,0)); }
  /* any home pocket not reached (detached by a split) gets placed as a root of its sea */
  home.forEach(h=>{ if(!pid.has(h)){ const s=pocketSea.get(h); place(h,P[s][0]+ru(-seaR[s],seaR[s])*.5,P[s][1]+ru(-seaR[s],seaR[s])*.5,-60,prad(h),s,-1,0); } });

  /* 9. songs: artists cluster within their pocket, louder songs higher */
  progress('songs',.82);
  const num=(r,k,d=0)=>{ const v=parseFloat(r[k]); return isFinite(v)?v:d; };
  const energy=rows.map(r=>num(r,'Energy')), valence=rows.map(r=>num(r,'Valence'));
  const pos=new Array(N);
  for(const [g,mem] of members){ const pk=pockets[pid.get(g)]; const byArt=new Map();
    mem.forEach(i=>{ const a=firstArtist[i]; if(!byArt.has(a)) byArt.set(a,[]); byArt.get(a).push(i); });
    const arts=[...byArt.keys()].sort((a,b)=>byArt.get(b).length-byArt.get(a).length); const golden=Math.PI*(3-Math.sqrt(5));
    arts.forEach((a,k)=>{ const rr=pk.r*.9*Math.sqrt((k+.5)/arts.length), ang=k*golden+rng()*.3; const ax=pk.x+Math.cos(ang)*rr, az=pk.z+Math.sin(ang)*rr; const sr=3+3*Math.sqrt(byArt.get(a).length);
      byArt.get(a).forEach(i=>{ const t=rng()*TAU, q=sr*Math.sqrt(rng()); const y=pk.y-(1-energy[i])*(LAYER*.8)+ru(-4,4); pos[i]=[+(ax+Math.cos(t)*q).toFixed(1),+y.toFixed(1),+(az+Math.sin(t)*q).toFixed(1)]; }); }); }

  progress('done',1);
  const enArtists=x=>(x||'').split(';').map(a=>en(a.trim())).join(', ');
  return {
    v:2, meta:{songs:N, seas:S, built:new Date().toISOString().slice(0,10), ms:Date.now()-t0},
    seas:seaDefs.map((s,i)=>({n:s.n,x:+P[i][0].toFixed(1),z:+P[i][1].toFixed(1),r:+seaR[i].toFixed(1),c:seaCount[i]})),
    pockets, playlists:[],
    songs:{
      id:rows.map(r=>(r['Track URI']||'').split(':').pop()),
      t:rows.map(r=>en(r['Track Name']||'')), a:rows.map(r=>enArtists(r['Artist Name(s)'])), al:rows.map(r=>en(r['Album Name']||'')),
      g:T.map(t=>t.map(genEn).join(', ')), pk:home.map(h=>pid.get(h)), inf:inferred,
      e:energy.map(x=>Math.round(x*100)), v:valence.map(x=>Math.round(x*100)),
      bpm:rows.map(r=>Math.round(num(r,'Tempo'))), dn:rows.map(r=>Math.round(num(r,'Danceability')*100)), ac:rows.map(r=>Math.round(num(r,'Acousticness')*100)),
      sp:rows.map(r=>Math.round(Math.min(1,num(r,'Speechiness')*2.5)*100)), ins:rows.map(r=>Math.round(num(r,'Instrumentalness')*100)),
      ld:rows.map(r=>Math.round(Math.min(1,Math.max(0,(num(r,'Loudness',-30)+30)/28))*100)),
      xs:xseas, p:pos,
    }};
}

if(typeof module!=='undefined') module.exports={build,parseCSV};
if(typeof self!=='undefined' && typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
  self.onmessage=e=>{ try{ const o=build(e.data.files,(step,f)=>self.postMessage({type:'progress',step,f})); self.postMessage({type:'done',ocean:o}); }
    catch(err){ self.postMessage({type:'error',message:err.message||String(err)}); } };
}
