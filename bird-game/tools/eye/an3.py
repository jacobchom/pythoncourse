import sys; sys.path.insert(0,'face'); from an2 import *
def kern(mode,pl,n,gam,lam,seeds=(1,2,3),eq=0,sel=('d','turn','sweep')):
    res=[]
    for s in seeds:
        c,t,T,Y=prep(s);ix=[i for i,r in enumerate(c) if r['tag'].startswith(sel)];c=[c[i] for i in ix];T=T[ix]
        F=np.array([fv(r,mode) for r in c]);G=np.array([fv(r,mode) for r in t]);m,sd=F.mean(0),F.std(0)+1e-6;U,V=(F-m)/sd,np.clip((G-m)/sd,-5,5)
        Pc=np.array([patch(r,n) for r in c]);Pt=np.array([patch(r,n) for r in t]);mm=Pc.mean(0);k=pl/np.sqrt(Pc.shape[1]);A=np.hstack([U*.6,(Pc-mm)*k]);D=np.hstack([V*.6,(Pt-mm)*k])
        d=lambda a,b:((a**2).sum(1)[:,None]+(b**2).sum(1)[None]-2*a@b.T)
        K=lambda a,b:(a@b.T)+1+ (gam*np.exp(-d(a,b)/(2*np.median(d(A,A)))) if gam else 0)
        al=np.linalg.solve(K(A,A)+lam*len(A)*np.eye(len(A)),T);E=K(D,A)@al-Y
        for q in('still','move'):
            tg=sorted({r['tag'] for r in t if r['tag'].startswith(q)});g=np.array([np.mean([E[i] for i,r in enumerate(t) if r['tag']==w],0) for w in tg]);res.append((q,np.hypot(*g.T).mean()/2,*np.abs(g).mean(0)/2))
    a=[np.mean([x[1:] for x in res if x[0]==k],0)*100 for k in('still','move')];print(f'{mode} pl{pl} n{n} gam{gam} lam{lam} {"/".join(sel)} still {a[0][0]:.1f} ({a[0][1]:.1f},{a[0][2]:.1f}) move {a[1][0]:.1f} ({a[1][1]:.1f},{a[1][2]:.1f})',flush=True)
if __name__=='__main__':
    for n in((12,8),(18,12),(24,18)):
        for pl in(3,8): 
            for lam in(.0005,.005): kern('ab',pl,n,0,lam)
    for gam in(5,30):
        for lam in(.0005,.005): kern('ab',8,(18,12),gam,lam)
    kern('ab',8,(18,12),0,.0005,sel=('d','turn')); kern('ab',8,(18,12),0,.0005,sel=('d','sweep')); kern('ab',8,(18,12),0,.0005,sel=('sweep',))
