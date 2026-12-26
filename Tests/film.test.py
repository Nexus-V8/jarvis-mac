"""gcc -O2 -I../Sources -shared -fPIC -o film.so ../Sources/Film.c -lm && python3 film.test.py ./film.so [une-video.mp4]
Avec une vraie vidéo, ffmpeg en sort des miniatures ; elle est rejouée à la suite pour imiter TikTok."""
import ctypes,random,subprocess,sys,os
C=ctypes.CDLL(os.path.abspath(sys.argv[1]));T=1024;R=5
def fin(h,s,de=1):
    """La première seconde où JARVIS s’arrêterait, et pourquoi."""
    b=b''.join(h);son=(ctypes.c_float*len(h))(*s[:len(h)])
    for n in range(max(R,de*R),len(h)+1,R):
        e=C.film_etat(b,son,n)
        if e:return n/R,('','boucle','fini')[e]
    return None
def choisir(h,m):
    c=(ctypes.c_int*m)();n=C.film_choisir(b''.join(h),len(h),m,c);return list(c[:n])
random.seed(5)
def plan():
    g=[[random.randrange(256) for _ in range(5)] for _ in range(5)];return bytes(g[y*5//32][x*5//32] for y in range(32) for x in range(32))
def bouger(p,k=5):return bytes(max(0,min(255,x+random.randint(-k,k))) for x in p)
def cadre(p,q):return bytes(p[i] if 10<=i%32<22 and 8<=i//32<20 else q[i] for i in range(T))   # petite vidéo dans une grande page immobile
decor=plan()
for nom,f in (('plein écran',lambda p:p),('petite, dans une page',lambda p:cadre(p,decor))):
    plans=[plan() for _ in range(12)];film=[f(bouger(p)) for p in plans for _ in range(3*R)];son=[.05]*len(film)
    assert fin(film,son) is None,nom+' : va au bout'
    for dec in (0,1,2,3,4):
        r=fin(film+[bouger(x,3) for x in film[dec:]],[.05]*(2*len(film)-dec));assert r and r[1]=='boucle' and 40<=r[0]<=46,(nom,dec,r)
    fixe=f(plan());r=fin(film+[fixe]*30*R,son+[0.]*30*R);assert r and r[1]=='fini' and r[0]<=48,(nom,r)
assert fin([decor]*200*R,[.05]*200*R) is None,'image fixe avec quelqu’un qui parle : ce n’est pas fini'
c=choisir(film[::R],24);assert c==sorted(set(c)) and 12<=len(c)<=24 and {x//3 for x in c}==set(range(12)),c
assert choisir([decor]*50,24)==[0] and choisir([],24)==[]
noir=bytes([4]*T);assert C.film_noir(noir*9,9) and not C.film_noir(decor*9,9)
def mini(l,h,f,reste=16):
    pas=l*4+reste;b=bytearray(pas*h)
    for y in range(h):
        for x in range(l):b[y*pas+x*4:y*pas+x*4+4]=bytes(f(x/l,y/h))+b'\xff'
    g=ctypes.create_string_buffer(T);C.film_miniature(bytes(b),l,h,ctypes.c_long(pas),g);return g.raw
g=mini(200,120,lambda x,y:(255,255,255) if x<.5 else (0,0,0));assert all((g[i]>250)==(i%32<16) for i in range(T)) and max(g)==255
g=mini(97,61,lambda x,y:(0,0,255) if y>.5 else (0,255,0));assert 145<=g[0]<=152 and 74<=g[-1]<=78   # vert plus clair que rouge
for v in sys.argv[2:]:
    a=subprocess.run(['ffmpeg','-v','error','-i',v,'-vf','fps=30,scale=32:32:flags=area,format=gray','-f','rawvideo','-'],capture_output=True).stdout
    a=[a[i:i+T] for i in range(0,len(a)-T+1,T)];d=len(a)/30
    print('vidéo réelle :',round(d),'s, une seule lecture :',fin(a[::6],[.05]*len(a)),', images gardées :',len(choisir(a[::30],24)))
    for debut in (0,1/6,.5,7.37,23.1,41.8):   # il appelle JARVIS au milieu, et la vidéo repart à un instant quelconque
        x=a[int(debut*30):]+a+a;print('   prise à',round(debut,2),'s → arrêt après',fin(x[::6],[.05]*len(x)),'(un tour complet =',round(d,1),'s)')
print('ok    film')
