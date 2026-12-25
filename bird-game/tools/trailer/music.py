import numpy as np, sys, wave
SR=48000; rng=np.random.default_rng(4)
def env(n,a,d,p=1.0):
    t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-4))*np.exp(-t/d)**p
def nt(m): return 440*2**((m-69)/12)
def lp(x,fc):  # one-pole twice, by fft
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/fc)**2)**1.2,len(x))
def hp(x,fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR)+1e-6; return np.fft.irfft(X/(1+(fc/f)**2)**1.2,len(x))
class Mix:
    def __init__(s,L): s.n=int(L*SR)+SR*4; s.d=np.zeros((2,s.n)); s.w=np.zeros((2,s.n))
    def add(s,x,t,g=1,pan=0,wet=.25):
        i=int(t*SR); x=x[:max(0,s.n-i)]; l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
        for c,k in((0,l),(1,r)): s.d[c,i:i+len(x)]+=x*g*k; s.w[c,i:i+len(x)]+=x*g*k*wet
    def out(s,f,L,fade=1.5,drive=1.0):
        n=int(2.6*SR); t=np.arange(n)/SR; o=[]
        for c in(0,1):
            ir=lp(rng.normal(size=n)*np.exp(-t/.75),5200); ir/=np.sqrt((ir**2).sum()); N=s.n+n
            o.append(s.d[c]+np.fft.irfft(np.fft.rfft(s.w[c],N)*np.fft.rfft(ir,N),N)[:s.n])
        o=np.array(o)[:,:int(L*SR)]; o/=np.abs(o).max()/1.5; o=np.tanh(o*drive); k=int(fade*SR); o[:,-k:]*=np.linspace(1,0,k)**1.5
        o=o/np.abs(o).max()*.89; w=wave.open(f,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o.T*32767).astype('<i2').tobytes()); w.close()
def strings(f,d,bright=1800,a=.5):
    n=int((d+.8)*SR); t=np.arange(n)/SR; x=np.zeros(n)
    for k in range(6):
        fr=f*(1+rng.normal()*.0035); vib=.0025*np.sin(2*np.pi*(5+rng.random())*t+rng.random()*6)*np.minimum(1,t/1.0); ph=2*np.pi*np.cumsum(fr*(1+vib))/SR+rng.random()*6
        for h in range(1,min(14,int(9000/f))+1): x+=np.sin(ph*h)/h*np.exp(-h*f/bright)
    return x/6*np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d+.8-t)/.8))
def piano(f,d=2.2):
    n=int(d*SR); t=np.arange(n)/SR; x=np.zeros(n)
    for h in range(1,9): x+=np.sin(2*np.pi*f*h*np.sqrt(1+.0004*h*h)*t)*np.exp(-t*(1.1+.55*h))/h**1.25
    return x*np.minimum(1,t/.004)
def boom(f0=95,f1=38,d=1.1):
    n=int(d*2*SR); t=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-t/.05); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/(d*.45))+lp(rng.normal(size=n),900)*np.exp(-t/.03)*.6
def noise(d,lo,hi,dec): n=int(d*SR); return hp(lp(rng.normal(size=n),hi),lo)*np.exp(-np.arange(n)/SR/dec)
def riser(d,lo=300,hi=7000):
    n=int(d*SR); t=np.linspace(0,1,n); x=rng.normal(size=n); return (hp(lp(x,1500),lo)*(1-t)+hp(x,2500)*t*.8)*t**2.6
def brass(f,d,a=.05):
    n=int((d+.25)*SR); t=np.arange(n)/SR; x=np.zeros(n); b=np.minimum(1,t/a)*np.exp(-t*.5)
    for q in(.997,1.0,1.004):
        for h in range(1,12): x+=np.sin(2*np.pi*f*q*h*t+q*9)/h*b**(1+h*.35)
    return x/3*np.minimum(1,np.maximum(0,(d+.25-t)/.25))
def A():
    L=43.0; m=Mix(L); B=.625; bar=2.5; ch=[[50,57,62,66],[47,54,59,62],[43,50,59,62],[45,52,57,61]]  # D Bm G A
    for i in range(16):
        c=ch[i%4]; t=i*bar; big=min(1,.35+i/12); d=bar
        if i==10: continue                         # the held breath before the strike
        if i>=13: c=[[43,50,59,62],[45,52,57,64],[50,57,62,66],[50,57,62,66]][i-13]
        for k,p in enumerate(c): m.add(strings(nt(p),d,900+1700*big,.7 if i<2 else .25),t,.16*(.6+big*.6),(-.5,.4,-.2,.5)[k],.5)
        if i>=4: 
            for k,p in enumerate(c[1:]): m.add(strings(nt(p+12),d,2600,.2),t,.075*big,(.6,-.6,.2)[k],.5)
        m.add(strings(nt(c[0]-12),d,500,.1),t,.3*big,0,.15)
        if i<13:
            ar=[c[0]+12,c[1]+12,c[2]+12,c[3]+12,c[2]+12,c[1]+12,c[3]+12,c[2]+24]
            for k,p in enumerate(ar):
                if i<1 and k%2: continue
                m.add(piano(nt(p)),t+k*B/2,.17*(.75+.25*(k%4==0))*(.8+.3*big),.35*np.sin(k*1.7),.45)
        if i>=4 and i<14:
            for k,g in((0,1),(1.5,.55),(2,.8),(3,.6),(3.5,.75)) if i>=6 else ((0,1),(2,.6)): m.add(boom(110,48,.6),t+k*B,.36*g,0,.35)
        if i>=6 and i<13:
            for k in range(16): m.add(noise(.07,5000,14000,.018),t+k*B/4,.05*(1+.8*(k%4==0)),.3*(-1)**k,.1)
    mel=[(5,74,1.5),(5.6,78,1),(6,81,2.4),(7,79,1.2),(7.5,78,1.2),(8,76,2.4),(9,74,1.2),(9.5,76,1.2),(13,79,1.25),(13.5,81,1.25),(14,86,2.5),(15,85,2.4),(16,86,2.5)]
    for b,p,d in mel:
        if b*bar<L-1: m.add(strings(nt(p),d,3200,.12),b*bar,.17,.1,.55)
    m.add(riser(2.4),10-2.4,.35,0,.3); m.add(riser(3.0),28.67-3.0,.6,0,.3); m.add(boom(120,34,2.2),28.67,1.0,0,.6); m.add(noise(2.5,3000,14000,.7),28.67,.18,0,.5)
    for t in(0,10,15,33.75): m.add(boom(100,34,2),t,.6 if t else .3,0,.6); m.add(noise(2.5,3500,14000,.7),t,.12 if t else .03,0,.5)
    m.add(piano(nt(38),5)+piano(nt(50),5),38.75,.3,0,.6); return m,'mA.wav',L
def BB():
    L=47.2; m=Mix(L); q=60/140; bar=q*4; T0=4.8
    for k,(p,t) in enumerate([(76,.2),(79,.6),(83,1.0),(81,1.4),(79,2.0),(76,2.4),(74,2.8),(76,3.4)]): m.add(piano(nt(p),1.0),t,.2,.3*(-1)**k,.5)
    for p in(52,59,64,67): m.add(strings(nt(p),3.7,1200,.6),.1,.07,0,.5)
    root=[40,40,43,38]
    def sbass(f,d):
        n=int(d*SR); t=np.arange(n)/SR; x=sum(np.sin(2*np.pi*f*r*h*t)/h*np.exp(-h*f/(700+1600*np.exp(-t/.09).mean())) for r in(.995,1.005) for h in range(1,18)); return np.tanh(x*1.4)*np.minimum(1,t/.003)*np.exp(-t/(d*.9))
    def kick(): return boom(170,46,.32)
    def snare(): n=int(.3*SR); t=np.arange(n)/SR; return noise(.3,900,9000,.075)*1.1+np.sin(2*np.pi*190*t)*np.exp(-t/.06)*.8
    for i in range(24):
        t=T0+i*bar; r=root[(i//2)%4]; calm=i in(6,7) ; last=i>=20
        if last: r=[36,38,40,40][i-20]
        for k in range(8):
            if last and k%2: continue
            if (k in(3,) and i%2): continue
            o=12 if k in(3,6) else 0; m.add(sbass(nt(r+o),q*.48 if not last else q*.9),t+k*q/2,.26,0,.05)
        for b in((0,.0),(1.5,0),(2.5,0)) if not last else ((0,0),(2,0)): m.add(kick(),t+b[0]*q,.62,0,.06)
        for b in(1,3): m.add(snare(),t+b*q,.36,0,.25)
        for k in range(16):
            if last and k%2: continue
            m.add(noise(.05,6500,15000,.014),t+k*q/4,.08*(1.6 if k%4==2 else .8),.35*(-1)**k,.08)
        if i%2==0 or last:
            c=[r+12,r+19,r+24] + ([r+27 if r in(40,) else r+28] if True else [])
            for k,p in enumerate(c): m.add(brass(nt(p),bar*(1.9 if last else .55)),t,.1 if not last else .085,(-.5,.5,0,.2)[k],.4)
        if i>=2 and i<20:
            rif=[(0,64),(.75,67),(1.5,71),(2.25,69),(3,67),(3.5,66)] if i%4<2 else [(0,64),(.75,67),(1.5,74),(2.25,71),(3,69),(3.5,67)]
            sh={40:0,43:3,38:-2}.get(r,0)*(1 if r!=40 else 0)
            for b,p in rif: m.add(brass(nt(p+sh*0),q*.42,.012),t+b*q,.075 if i<8 else .1,.25,.35)
        if last:
            for p,b,d in[[(76,0,1.8),(79,2,1.8)],[(78,0,1.8),(81,2,1.8)],[(83,0,3.8)],[(83,0,3.8),(88,0,3.8)]][i-20]: m.add(strings(nt(p),d*q,3500,.08),t+b*q,.2,0,.5)
    m.add(riser(1.1),T0-1.15,.5,0,.2); 
    for i in(0,3.5,7.5,14,20): m.add(boom(130,32,2.0),T0+i*bar,.75,0,.5); m.add(noise(2.2,3000,15000,.6),T0+i*bar,.16,0,.4)
    for i in(7.5,14,20): m.add(riser(bar),T0+(i-1)*bar,.35,0,.2)
    m.add(boom(120,30,2.6),T0+24*bar-.02,.9,0,.6); return m,'mB.wav',L
m,f,L=(A if sys.argv[1]=='A' else BB)(); m.out(f,L,2.0 if f=='mA.wav' else 1.0,1.15)
