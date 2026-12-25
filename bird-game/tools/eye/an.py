import json,numpy as np,sys,itertools
ER=[33,133,159,145,468];EL=[362,263,386,374,473]
def eye(P,I,iris=None):
    A,B,T,O,C=[np.array(P[str(i)][:2]) for i in I]
    if iris is not None: C=np.array(iris)
    u=B-A;l=np.hypot(*u);d=C-(A+B)/2
    return [(d@u)/l/l,(d[1]*u[0]-d[0]*u[1])/l/l,np.hypot(*(T-O))/l]
def load(f): return [r for r in json.load(open(f)) if not r.get('miss') and r['tag']!='warm']
def base(r):
    P=r['P'];M=r['M'];a,b=P['33'],P['263']
    return [np.arctan2(M[8],M[10]),np.arcsin(M[9]),(a[0]+b[0])/2/1280,(a[1]+b[1])/2/720,np.hypot(a[0]-b[0],a[1]-b[1])/1280]
def refine(r,k):
    p=r['patch'][k];G=np.array(p['g'],float).reshape(44,72);s=p['w']/72
    c=np.array(r['P'][str([468,473][k])][:2]);R=np.mean([np.hypot(*(np.array(r['P'][str(i)][:2])-c)) for i in ([469,470,471,472] if k==0 else [474,475,476,477])])
    I=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246] if k==0 else [263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466]
    pts=(np.array([r['P'][str(i)][:2] for i in I])-[p['cx'],p['cy']])/s+[36,22]
    Y,X=np.mgrid[0:44,0:72]+.5;ins=np.zeros((44,72),bool)
    for i in range(16):
        x1,y1=pts[i];x2,y2=pts[i-1];ins^=((y1>Y)!=(y2>Y))&(X<(x2-x1)*(Y-y1)/(y2-y1+1e-9)+x1)
    if ins.sum()<30: return c
    v=G[ins];lo,hi=np.percentile(v,8),np.percentile(v,92);th=lo+(hi-lo)*.5;w=np.clip((th-G)/(hi-lo+1e-9)*3,0,1)*ins
    c0=(c-[p['cx'],p['cy']])/s+[36,22];D=np.hypot(X-c0[0],Y-c0[1]);w=w*(D<R/s*1.35)
    if w.sum()<8:return c
    m=np.array([(w*X).sum(),(w*Y).sum()])/w.sum();return (m-[36,22])*s+[p['cx'],p['cy']]
def feats(r,mode):
    b=base(r);A,B=eye(r['P'],ER),eye(r['P'],EL);S=r['bs']
    if mode=='avg': return [(A[i]+B[i])/2 for i in range(3)]+b
    if mode=='two': return A[:2]+B[:2]+[(A[2]+B[2])/2]+b
    C,D=eye(r['P'],ER,refine(r,0)),eye(r['P'],EL,refine(r,1))
    if mode=='ref': return [(C[i]+D[i])/2 for i in range(3)]+b
    if mode=='both': return [(A[i]+B[i])/2 for i in range(3)]+[(C[0]+D[0])/2,(C[1]+D[1])/2]+b
    bl=[(S['eyeLookOutLeft']-S['eyeLookInLeft']+S['eyeLookInRight']-S['eyeLookOutRight'])/2,(S['eyeLookDownLeft']+S['eyeLookDownRight']-S['eyeLookUpLeft']-S['eyeLookUpRight'])/2]
    if mode=='bs': return [(A[i]+B[i])/2 for i in range(3)]+bl+b
    if mode=='all': return A[:2]+B[:2]+[(A[2]+B[2])/2]+bl+b
def basis(U,quad):
    n=U.shape[1];C=[np.ones(len(U))]+[U[:,i] for i in range(n)]
    if quad: 
        x,y=U[:,0],U[:,1];yw,pt=U[:,-5],U[:,-4]; C+=[x*x,y*y,x*y,x*yw,y*pt]
    return np.stack(C,1)
def ridge(A,T,lam,nl,lq,w=None):
    n=A.shape[1];reg=np.array([0]+[lam]*nl+[lq]*(n-1-nl))*len(A); W=np.ones(len(A)) if w is None else w
    return np.linalg.solve((A*W[:,None]).T@A+np.diag(reg),(A*W[:,None]).T@T)
def run(mode,use,quad,lam,lq,cen='mid',ret=False):
    out=[]
    for s in SEEDS:
        c=load(f'face/c{s}.json');t=load(f'face/t{s}.json');c=[r for r in c if any(r['tag'].startswith(u) for u in use)]
        F=np.array([feats(r,mode) for r in c]);G=np.array([feats(r,mode) for r in t])
        T=np.array([([float(v) for v in r['tag'].split(',')[1:]] if r['tag'][0]=='d' else [0,0] if r['tag']=='turn' else [r['x'],r['y']]) for r in c])
        m=np.median(F,0);sd=F.std(0)+1e-6;U,V=(F-m)/sd,(G-m)/sd
        A,B=basis(U,quad),basis(np.clip(V,-6,6),quad);W=ridge(A,T,lam,F.shape[1],lq);E=B@W-np.array([[r['x'],r['y']] for r in t])
        for k in('still','move'):
            tags=sorted({r['tag'] for r in t if r['tag'].startswith(k)});g=[np.mean([E[i] for i,r in enumerate(t) if r['tag']==q],0) for q in tags];one=E[[i for i,r in enumerate(t) if r['tag'].startswith(k)]]
            out.append((s,k,np.mean(np.hypot(*np.array(g).T))/2,np.mean(np.hypot(*one.T))/2,np.mean(np.abs(g),0)/2))
    r=lambda k,j:np.mean([o[j] for o in out if o[1]==k],0)
    return r('still',2),r('move',2),r('still',3),r('still',4),r('move',4)
if __name__=='__main__':
    SEEDS=[int(x) for x in sys.argv[1].split(',')]
    for mode in('avg','two','ref','both','bs','all'):
        for use in(('d','turn'),('d','turn','sweep')):
            for quad,lam,lq in((0,.004,.03),(1,.004,.03),(1,.0005,.003)):
                a=run(mode,use,quad,lam,lq);print(f'{mode:5s} {"+sweep" if len(use)>2 else "dots  "} q{quad} {lam} still {a[0]*100:.1f}% move {a[1]*100:.1f}% frame {a[2]*100:.1f}% | xy still {a[3][0]*100:.1f},{a[3][1]*100:.1f} move {a[4][0]*100:.1f},{a[4][1]*100:.1f}')
