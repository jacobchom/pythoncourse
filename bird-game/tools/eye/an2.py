import sys; sys.argv=['x','1']; sys.path.insert(0,'face'); import numpy as np, json; from an import *
def P2(r,i): return np.array(r['P'][str(i)][:2])
C={}
def raw(r,ref):
    M=r['M'];z=-M[14];s=1000/z  # px per cm, roughly
    o=[]
    for k,I in enumerate((ER,EL)):
        mid=(P2(r,I[0])+P2(r,I[1]))/2; ir=refine(r,k) if ref else P2(r,I[4]); d=(ir-mid)/s; o.append([d[0],-d[1],(mid[1]-P2(r,I[2])[1])/s,(mid[1]-P2(r,I[3])[1])/s])
    o=np.array(o);mid=(P2(r,33)+P2(r,133)+P2(r,263)+P2(r,362))/4
    return o,[M[8],M[9],(mid[0]-640)/s,(mid[1]-360)/s,z,np.arctan2(M[1],M[0])]
def patch(r,n=(12,8),eq=True):
    v=[]
    for p in r['patch']:
        G=np.array(p['g'],float).reshape(44,72)[4:40]; G=G.reshape(36,72); a=G[:n[1]*(36//n[1])].reshape(n[1],36//n[1],n[0],72//n[0]).mean((1,3)); a=(a-a.mean())/(a.std()+1e-6); v+=list(a.ravel())
    return v
def fv(r,mode):
    ref='r' in mode;o,h=raw(r,ref);a=o.mean(0);f=[a[0],a[1]]
    if '2' in mode: f=[o[0,0],o[1,0],o[0,1],o[1,1]]
    if 'b' in mode: q=raw(r,True)[0].mean(0); f+=[q[0],q[1]]
    if 'l' in mode: f+=[a[2],a[3]]
    if 'k' in mode: S=r['bs']; f+=[(S['eyeLookOutLeft']-S['eyeLookInLeft']+S['eyeLookInRight']-S['eyeLookOutRight'])/2,(S['eyeLookDownLeft']+S['eyeLookDownRight']-S['eyeLookUpLeft']-S['eyeLookUpRight'])/2]
    return f+h
def prep(s):
    if s in C: return C[s]
    c=load(f'face/c{s}.json');t=load(f'face/t{s}.json')
    T=np.array([([float(v) for v in r['tag'].split(',')[1:]] if r['tag'][0]=='d' else [0,0] if r['tag']=='turn' else [r['x'],r['y']]) for r in c]); C[s]=(c,t,T,np.array([[r['x'],r['y']] for r in t])); return C[s]
def go(mode,quad,lam,pl=None,seeds=(1,2,3),show=True,sweep=True):
    res=[]
    for s in seeds:
        c,t,T,Y=prep(s); 
        ix=[i for i,r in enumerate(c) if sweep or r['tag']!='sweep']; c=[c[i] for i in ix]; T=T[ix]
        F=np.array([fv(r,mode) for r in c]);G=np.array([fv(r,mode) for r in t]);m,sd=F.mean(0),F.std(0)+1e-6;U,V=(F-m)/sd,(G-m)/sd
        def B(U):
            q=[np.ones(len(U))]+list(U.T)
            if quad: 
                h=U[:,-6:];q+= [.4*U[:,0]**2,.4*U[:,1]**2,.4*U[:,0]*U[:,1]]+([.4*U[:,0]*h[:,0],.4*U[:,1]*h[:,1],.4*U[:,0]*h[:,4],.4*U[:,1]*h[:,4],.4*h[:,0]**2,.4*h[:,1]**2] if quad>1 else [])
            return np.stack(q,1)
        A,D=B(U),B(np.clip(V,-5,5))
        if pl:
            Pc=np.array([patch(r) for r in c]);Pt=np.array([patch(r) for r in t]);mm=Pc.mean(0);k=pl/np.sqrt(Pc.shape[1]);A=np.hstack([A,(Pc-mm)*k]);D=np.hstack([D,(Pt-mm)*k])
        reg=np.eye(A.shape[1])*lam*len(A);reg[0,0]=0;W=np.linalg.solve(A.T@A+reg,A.T@T);E=D@W-Y
        for k in('still','move'):
            tg=sorted({r['tag'] for r in t if r['tag'].startswith(k)});g=np.array([np.mean([E[i] for i,r in enumerate(t) if r['tag']==q],0) for q in tg]);res.append((k,np.hypot(*g.T).mean()/2,*np.abs(g).mean(0)/2))
    a=[np.mean([x[1:] for x in res if x[0]==k],0)*100 for k in('still','move')]
    if show: print(f'{mode:6s} q{quad} lam{lam} patch{pl} sweep{int(sweep)} still {a[0][0]:.1f} ({a[0][1]:.1f},{a[0][2]:.1f}) move {a[1][0]:.1f} ({a[1][1]:.1f},{a[1][2]:.1f})')
    return a
if __name__=='__main__':
    for m in('a','ar','ab','al','abl','ablk','2l'):
        for q,l in((0,.001),(1,.001),(2,.001)): go(m,q,l)
    go('ab',0,.001,sweep=False)
    for pl in(1,3):
        for l in(.003,.0005): go('ab',0,l,pl); go('abl',2,l,pl)
