"""gcc -O2 -I../Sources -shared -fPIC -o reseau.so ../Sources/Reseau.c && python3 reseau.test.py ./reseau.so
Un faux réseau de maison dans cet ordinateur : 127.0.0.x, avec deux adresses qui répondent."""
import ctypes,socket,sys,os,time
C=ctypes.CDLL(os.path.abspath(sys.argv[1]));ip=lambda s:int.from_bytes(socket.inet_aton(s),'big')
l=[]
for a in('127.0.0.23','127.0.0.201'):
    s=socket.socket();s.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1);s.bind((a,19999));s.listen(4);l.append(s)
t=(ctypes.c_uint*8)();d=time.time();n=C.reseau_ouverts(ctypes.c_uint(ip('127.0.0.1')),19999,900,t,8)
assert [socket.inet_ntoa(int(x).to_bytes(4,'big')) for x in t[:n]]==['127.0.0.23','127.0.0.201'],list(t[:n])
assert C.reseau_ouverts(ctypes.c_uint(ip('127.0.0.1')),19998,300,t,8)==0 and time.time()-d<8
avant=len(os.listdir('/proc/self/fd'));C.reseau_ouverts(ctypes.c_uint(ip('127.0.0.1')),19998,100,t,8);assert len(os.listdir('/proc/self/fd'))==avant   # tout est refermé
for a,b in(('192.168.1.5',1),('10.4.4.4',1),('172.16.0.1',1),('172.31.9.9',1),('172.32.0.1',0),('8.8.8.8',0),('192.169.0.1',0),('127.0.0.1',0)):assert bool(C.reseau_prive(ctypes.c_uint(ip(a))))==bool(b),a
print('ok    réseau')
