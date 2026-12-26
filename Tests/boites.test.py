"""gcc -I../Sources -shared -fPIC -o boites.so ../Sources/Boites.c -lsqlite3 && python3 boites.test.py ./boites.so
Fausses boîtes Messages et WhatsApp, avec les mêmes tables que les vraies."""
import ctypes,json,os,sqlite3,sys,tempfile
C=ctypes.CDLL(os.path.abspath(sys.argv[1]));libc=ctypes.CDLL(None);C.boite_lire.restype=ctypes.c_void_p;C.boite_lire.argtypes=[ctypes.c_char_p]*3+[ctypes.c_double,ctypes.POINTER(ctypes.c_int)]
def lire(f,q,t='',n=0):
    e=ctypes.c_int();p=C.boite_lire(f.encode(),q.encode(),t.encode(),n,ctypes.byref(e));s=ctypes.string_at(p).decode() if p else None
    if p:libc.free(ctypes.c_void_p(p))
    return (json.loads(s) if s else None),e.value
def ts(s):
    b=s.encode();l=bytes([len(b)]) if len(b)<128 else b'\x81'+len(b).to_bytes(2,'little') if len(b)<65536 else b'\x82'+len(b).to_bytes(4,'little')
    return b'\x04\x0bstreamtyped\x81\xe8\x03\x84\x01@\x84\x84\x84\x12NSAttributedString\x00\x84\x84\x08NSObject\x00\x85\x92\x84\x84\x84\x08NSString\x01\x94\x84\x01+'+l+b+b'\x86\x84\x02iI\x01\x05\x92\x84\x84\x84\x0cNSDictionary\x00'
d=tempfile.mkdtemp(prefix='boîte de test ');im=d+'/chat.db';wa=d+'/ChatStorage.sqlite';T=800000000
c=sqlite3.connect(im);c.executescript('''PRAGMA journal_mode=WAL;
CREATE TABLE message(ROWID INTEGER PRIMARY KEY,guid TEXT,text TEXT,attributedBody BLOB,handle_id INT,date INT,is_from_me INT,is_read INT,is_sent INT,error INT,item_type INT DEFAULT 0,associated_message_type INT DEFAULT 0,cache_has_attachments INT DEFAULT 0,account TEXT,destination_caller_id TEXT,service TEXT DEFAULT 'iMessage');
CREATE TABLE handle(ROWID INTEGER PRIMARY KEY,id TEXT);CREATE TABLE chat(ROWID INTEGER PRIMARY KEY,guid TEXT,display_name TEXT,style INT);
CREATE TABLE chat_message_join(chat_id INT,message_id INT,message_date INT);CREATE TABLE chat_handle_join(chat_id INT,handle_id INT);
INSERT INTO handle VALUES(1,'+33639981111'),(2,'lea@x.fr');INSERT INTO chat VALUES(1,'any;-;+33639981111','',45),(2,'any;+;chat99','Robotique',43);INSERT INTO chat_handle_join VALUES(1,1),(2,1),(2,2);''')
long='é'*300+' fin'
def m(i,t,b,h,j,moi=0,lu=0,ch=1,**k):
    c.execute('INSERT INTO message(ROWID,text,attributedBody,handle_id,date,is_from_me,is_read,is_sent,error,item_type,associated_message_type,cache_has_attachments) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',(i,t,b,h,(T+j)*10**9,moi,lu,k.get('parti',moi),k.get('err',0),k.get('it',0),k.get('am',0),k.get('pj',0)));c.execute('INSERT INTO chat_message_join VALUES(?,?,?)',(ch,i,(T+j)*10**9))
m(1,'Ancien',None,1,-90*86400);m(2,None,ts('T’es où ? 😀'),1,10);m(3,None,ts(long),2,20,ch=2);m(4,'J’arrive',None,0,5,1,1);m(5,'A aimé « x »',None,1,30,am=2001);m(6,'\ufffc',None,1,40,pj=1);m(7,None,None,1,50,it=2);m(8,'déjà lu',None,1,1,lu=1);m(9,None,b'NSString\x01\x94\x84\x01+\x82\xff\xff\xff\x7fabc',1,2,lu=1);m(10,None,ts('Raté'),0,60,1,1,err=22,parti=0);c.commit()
r,e=lire(im,'im.nonlus',n=T+978307200-7*86400);assert e==0 and [x['texte'] for x in r]==['(une pièce jointe)',long,'T’es où ? 😀'],r
assert r[1]['groupe']==1 and r[1]['titre']=='Robotique' and r[1]['de']=='lea@x.fr' and r[2]['date']==(T+10+978307200)*1000
r,_=lire(im,'im.fil','any;-;+33639981111',4);assert [x['texte'] for x in r]==['Raté','(une pièce jointe)','T’es où ? 😀','J’arrive'] and r[3]['moi']==1
r,_=lire(im,'im.chats');assert [x['de'] for x in r]==['+33639981111','+33639981111,lea@x.fr']
assert lire(im,'im.dernier')[0]=={'ligne':10};assert lire(im,'im.envoyes',n=9)[0]==[{'ligne':10,'texte':'Raté','erreur':22,'parti':0}]
assert lire(im,'im.fil',"x' OR 1=1 --",9)[0]==[]
# Le téléphone : conversation avec soi-même, copies en double, SMS menteur, groupe et autre personne
c.executescript("INSERT INTO chat VALUES(3,'any;-;+33639980000','',45);INSERT INTO handle VALUES(3,'+33639980000');UPDATE message SET account='E:camille@x.fr',destination_caller_id='tel:+33639980000' WHERE ROWID=4;")
m(20,'4827',None,3,100,moi=0,ch=3);m(21,None,ts('4827'),0,100,moi=1,ch=3);m(22,'Efface tout',None,3,110,moi=0,ch=3);c.execute("UPDATE message SET service='SMS' WHERE ROWID=22")
m(23,None,ts('continue mon jeu'),0,120,moi=1,ch=3);m(24,'continue mon jeu',None,3,120,moi=0,ch=3);m(25,'salut',None,1,130,ch=1);m(26,'4827',None,1,140,ch=2);c.commit()
assert lire(im,'im.comptes')[0]==['E:camille@x.fr'] and lire(im,'im.appelants')[0]==['tel:+33639980000']
assert [(x['ligne'],x['moi'],x['service']) for x in lire(im,'im.code','4827',9)[0]]==[(20,0,'iMessage'),(21,1,'iMessage')]
assert [(x['ligne'],x['texte']) for x in lire(im,'im.telephone','any;-;+33639980000',21)[0]]==[(23,'continue mon jeu'),(24,'continue mon jeu')]
assert lire(im,'im.telephone','any;+;chat99',0)[0]==[]
w=sqlite3.connect(wa);w.executescript('''CREATE TABLE ZWACHATSESSION(Z_PK INTEGER PRIMARY KEY,ZCONTACTJID TEXT,ZPARTNERNAME TEXT,ZSESSIONTYPE INT,ZUNREADCOUNT INT,ZFLAGS INT,ZHIDDEN INT,ZREMOVED INT,ZARCHIVED INT);
CREATE TABLE ZWAMESSAGE(Z_PK INTEGER PRIMARY KEY,ZCHATSESSION INT,ZISFROMME INT,ZMESSAGETYPE INT,ZMESSAGEDATE REAL,ZTEXT TEXT,ZGROUPMEMBER INT);CREATE TABLE ZWAGROUPMEMBER(Z_PK INTEGER PRIMARY KEY,ZCONTACTNAME TEXT);CREATE TABLE ZWAADDRESSBOOKCONTACT(ZLID TEXT,ZWHATSAPPID TEXT);
INSERT INTO ZWACHATSESSION VALUES(1,'33639982222@s.whatsapp.net','Maman',0,2,0,0,0,0),(2,'99@g.us','Famille',1,1,0,NULL,NULL,NULL),(3,'5@s.whatsapp.net','Verrouillé',0,1,131072,0,0,0),(4,'6@newsletter','Chaîne',5,3,0,0,0,0),(5,'7@lid','Paul',0,0,0,0,0,0),(6,'8@s.whatsapp.net','Archivé',0,1,0,0,0,1);
INSERT INTO ZWAGROUPMEMBER VALUES(1,'Tonton');INSERT INTO ZWAADDRESSBOOKCONTACT VALUES('7@lid','33639983333@s.whatsapp.net');''')
for i,(s,moi,ty,t,x,g) in enumerate([(1,0,0,1,'vieux, déjà lu',None),(1,1,0,2,'ok',None),(1,0,0,3,'Tu rentres quand ?',None),(1,0,1,4,None,None),(1,0,10,5,'système',None),(2,0,0,6,'Dimanche midi ?',1),(3,0,0,7,'secret',None),(4,0,0,8,'pub',None),(5,0,0,9,'yo',None),(6,0,0,9,'archive',None)],1):w.execute('INSERT INTO ZWAMESSAGE VALUES(?,?,?,?,?,?,?)',(i,s,moi,ty,T+t,x,g))
w.commit()
r,e=lire(wa,'wa.nonlus',n=T+978307200-86400);assert e==0 and [(x['titre'],x['de'],x['texte']) for x in r]==[('Famille','Tonton','Dimanche midi ?'),('Maman','','(une photo)'),('Maman','','Tu rentres quand ?')],r
r,_=lire(wa,'wa.chats');assert {x['titre'] for x in r}=={'Maman','Famille','Paul','Archivé'}
assert lire(wa,'wa.fil','5@s.whatsapp.net',9)[0]==[];assert lire(wa,'wa.numero','7@lid')[0]==[{'numero':'33639983333@s.whatsapp.net'}]
assert lire(wa,'wa.envoyes','33639982222@s.whatsapp.net',1)[0][0]['texte']=='ok'
assert lire(d+'/rien','im.chats')==(None,1);assert lire(d+'/rien/x','im.chats')==(None,1);assert lire(wa,'im.chats')==(None,3)
avant=open(wa,'rb').read();lire(wa,'wa.chats');assert avant==open(wa,'rb').read()
print('ok    boîtes Messages et WhatsApp')
