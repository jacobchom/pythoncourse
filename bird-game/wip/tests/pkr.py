import sys,json,collections,math
W=collections.defaultdict(lambda:[0,0]);H=collections.defaultdict(lambda:[0,0]);HMo=collections.defaultdict(lambda:[0,0]);A=collections.defaultdict(lambda:[[],[]]);miss=collections.Counter();n=0;M=collections.defaultdict(list);S=collections.defaultdict(list);tl=collections.defaultdict(list);side=[0,0]
P={}
for f in sys.argv[1:]:
    for l in open(f):
        if not l.startswith('{'):
            if 'ERR' in l and 'ERR []' not in l: print(f,l[:300])
            continue
        r=json.loads(l); n+=1; w=r['w']; tl[r['mode']].append(r['t']); sc=r['sc']
        if w in(0,1): side[w]+=1
        m=(sc[0]-sc[1])/max(1,max(sc)) if r['mode']=='knockout' else (1 if w==0 else -1 if w==1 else 0)
        for u in r['u']:
            h=u[0]; won=u[1]==w
            for i in (0,1):
                S[h].append(0)
                if u[8][i]: A[h][i].append(u[8][i])
                else: miss[(h,i)]+=1
            if w in(0,1):
                H[h][won]+=1; HMo[(r['mode'],h)][won]+=1
                for i in (0,1):
                    if u[7][i]>=0: W[(h,i,u[7][i])][won]+=1; M[(h,i,u[7][i])].append(m if u[1]==0 else -m)
print('matches',n,'side',side,{k:(len(v),sorted(v)[len(v)//2]) for k,v in tl.items()})
med=lambda v:sorted(v)[len(v)//2] if v else 0
for h in H:
    a,b=H[h]; print('%-9s win %.1f%% n %d (se %.1f)  t1 med %d t2 med %d  never %.0f%% %.0f%% '%(h,100*b/(a+b),a+b,50/math.sqrt(a+b),med(A[h][0]),med(A[h][1]),100*miss[(h,0)]/(a+b),100*miss[(h,1)]/(a+b)),{m:round(100*v[1]/sum(v)) for (m,hh),v in HMo.items() if hh==h})
ID={'bastille':[['stored','anvil'],['lee','after']],'redline':[['lap','bounce'],['finish','spare']],'hush':[['moon','lull'],['pair','omen']],'ironclaw':[['leash','barbs'],['ram','cover']],'longshot':[['snap','string'],['web','cold']],'patch':[['lifts','fork'],['leech','loyal']]}
for h in ID:
    for i in (0,1):
        a,b=W[(h,i,0)],W[(h,i,1)]
        if not sum(a) or not sum(b): continue
        pa,pb=a[1]/sum(a),b[1]/sum(b); se=math.sqrt(pa*(1-pa)/sum(a)+pb*(1-pb)/sum(b)); x,y=M[(h,i,0)],M[(h,i,1)]; mx,my=sum(x)/len(x),sum(y)/len(y); v=lambda z,m:sum((q-m)**2 for q in z)/len(z)
        print('%-9s T%d %-7s %.1f%% (%d)  %-7s %.1f%% (%d)  diff %+.1f se %.1f  | margin diff %+.3f se %.3f z %.1f'%(h,i+1,ID[h][i][0],100*pa,sum(a),ID[h][i][1],100*pb,sum(b),100*(pa-pb),100*se,mx-my,math.sqrt(v(x,mx)/len(x)+v(y,my)/len(y)),(mx-my)/math.sqrt(v(x,mx)/len(x)+v(y,my)/len(y)+1e-9)))
