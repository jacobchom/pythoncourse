# edit.py A|B <out> : cut the rendered shots to the music, add titles and mix the game's own sound under the score
import subprocess, sys, json, os
W,H=1920,1080; which=sys.argv[1]; out=sys.argv[2]; FPS=24
b=.625; q=60/140; bar=q*4
A=[('clouds',0,5.0),('fjord',.2,2.5),('tropics',0,2.5),('boat',.6,2.5),('canyon',.5,2.5),('ravine',.5,2.5),('s_falcon',0,1.875),('s_eagle',0,1.875),('s_osprey',0,1.875),('s_owl',0,1.875),('dive',0,3.125),('strike',0,3.125),('storm',0,2.5),('finale',0,7.5)]
B=[('calm',0,4.45),('BLACK',0,.35),('red',.1,1.25*bar),('chase',0,2*bar),('brawl1',4.0,.25*bar),('roster',0,4*bar),('dome',0,2*bar),('snipe',.4,1.5*bar),('cage',.1,1.75*bar),('eggs',.3,1.25*bar),('brawl3',0,1.75*bar),('brawl2',0,2.5*bar),('brawl1',2.7,.75*bar),('eggs',2.28,1*bar),('squad',0,8.1)]
S=A if which=='A' else B
t=0; at={}; F=[]
for n,o,d in S:
    f0=round(t*FPS); t+=d; F.append((n,round(o*FPS),round(t*FPS)-f0,f0/FPS)); at[n]=f0/FPS if d>1.2 or n not in at else at[n]
L=t
# picture: hard-link a numbered sequence
D=f'seq_{which}'; subprocess.run(['rm','-rf',D]); os.makedirs(D); k=0
for n,o,c,st0 in F:
    for i in range(c):
        if n=='BLACK': src='black.jpg'
        else:
            src=f'r_{n}/{min(o+i,len([x for x in os.listdir("r_"+n) if x.endswith("jpg")])-1):04d}.jpg'
        os.link(src,f'{D}/{k:05d}.jpg'); k+=1
json.dump(at,open(f'at_{which}.json','w'))
T=json.load(open('titles.json'))[which]  # [png, shot, start, dur, fade]
inp=['-framerate',str(FPS),'-i',f'{D}/%05d.jpg']; fc=[f'[0:v]scale={W}:{H}:flags=lanczos,unsharp=5:5:0.3:5:5:0[v0]']; vi=1
for i,(png,shot,s,d,f) in enumerate(T):
    st=at[shot]+s; inp+=['-loop','1','-framerate',str(FPS),'-t',f'{L+1:.2f}','-i',f'titles/{png}.png']
    fc.append(f'[{vi}:v]format=rgba,fade=in:st={st:.3f}:d={f}:alpha=1,fade=out:st={st+d-f:.3f}:d={f}:alpha=1[t{i}]'); fc.append(f"[v{i}][t{i}]overlay=0:0:enable='between(t,{st:.3f},{st+d:.3f})':shortest=0[v{i+1}]"); vi+=1
n=len(T); fade=f'fade=out:st={L-.9:.3f}:d=0.9' if which=='A' else f'fade=out:st={L-.6:.3f}:d=0.6'
fc.append(f'[v{n}]trim=duration={L:.3f},fade=in:st=0:d=0.8,{fade},format=yuv420p[v]')
# sound: each shot's own audio, then the music on top
au=[]; ai=vi
G=json.load(open('gain.json'))
for n_,o,c,st0 in F:
    if n_=='BLACK' or not os.path.exists(f'r_{n_}/a.wav'): continue
    inp+=['-i',f'r_{n_}/a.wav']; d=c/FPS; ms=int(st0*1000); fc.append(f'[{ai}:a]atrim={o/FPS:.3f}:{o/FPS+d:.3f},asetpts=PTS-STARTPTS,afade=in:d=0.03,afade=out:st={max(0,d-.12):.3f}:d=0.12,volume={G.get(n_,1.0)},adelay={ms}|{ms}[a{ai}]'); au.append(f'[a{ai}]'); ai+=1
inp+=['-i',f'm{which}.wav']; fc.append(f'[{ai}:a]treble=g=5:f=3000,volume={0.62 if which=="A" else 0.6}[mu]')
fc.append(f'{"".join(au)}amix=inputs={len(au)}:normalize=0[fx]'); fc.append(f'[fx][mu]amix=inputs=2:normalize=0,atrim=0:{L:.3f},loudnorm=I=-15:TP=-1.2:LRA=11,aresample=48000[a]')
cmd=['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(fc),'-map','[v]','-map','[a]','-c:v','libx264','-preset','fast','-crf','23','-maxrate','9M','-bufsize','18M','-r',str(FPS),'-c:a','aac','-b:a','192k','-movflags','+faststart','-t',f'{L:.3f}',out]
subprocess.run(cmd,check=True); print(out,round(L,2),'s',k,'frames',at)
