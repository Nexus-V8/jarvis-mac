const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../Cerveau/cerveau.js');
const cas={
 'Ouvre Safari':['ouvrir','Safari'],'Est-ce que tu peux ouvrir Notes s’il te plaît ?':['ouvrir','Notes'],'ouvre l’application Calculatrice':['ouvrir','Calculatrice'],
 'Ouvre YouTube':['site','YouTube'],'ouvre m bloc':['ouvrir','mBlock'],'Ouvre mBlock.':['ouvrir','mBlock'],'Quitte Safari':['quitter','Safari'],
 'Mets le volume à 30 %':['volume','30'],'mets le son à trente':['volume','30'],'Monte le son':['volume','+12'],'Coupe le son':['volume','muet'],'Baisse la luminosité':['ecran','-'],
 'Pause':['media','lecture'],'musique suivante':['media','suivant'],'Mode sombre':['theme','sombre'],'Fais une capture d’écran':['capture',''],
 'Verrouille le Mac':['verrouiller',''],'Éteins le Mac':['eteindre',''],'Éteins l’ordinateur':['eteindre',''],
 'Allume la lumière du salon':['maison','Allume la lumière du salon'],'éteins le salon':['maison','éteins le salon'],'Ferme les volets':['maison','Ferme les volets'],'mets le chauffage à 20':['maison','mets le chauffage à 20'],
 'Quelle heure est-il ?':['heure',''],'quel jour on est':['date',''],'Combien il reste de batterie ?':['batterie',''],
 'Mets un minuteur de dix minutes':['minuteur','600'],'minuteur 1 heure et demie':['minuteur','5400'],'Préviens-moi dans 30 secondes':['minuteur','30'],
 'Cherche un tuto Blender sur YouTube':['chercher','un tuto Blender'],'Écris Bonjour à tous':['taper','Bonjour à tous'],'Clique sur Envoyer':['bouton','Envoyer'],
 'Colle':['touche','coller'],'nouvel onglet':['touche','onglet'],'ouvre mes téléchargements':['dossier','Téléchargements'],'Supprime test.txt':['corbeille','test.txt'],
 'Code-moi un robot qui évite les obstacles dans mBlock':['coder','un robot qui évite les obstacles'],'code moi un suiveur de ligne sur m block':['coder','un suiveur de ligne'],
 'Programme un robot qui avance':['coder','un robot qui avance'],'installe Blender':['installer','Blender'],'Affiche les infos de mon Mac':['infos',''],'arrête d’écouter':['pause','']};
test('Phrases courantes comprises sans IA',()=>{for(const [q,[k,a]] of Object.entries(cas)){const r=C.direct(q);assert.ok(r,q);assert.equal(r.k,k,q);assert.equal(r.a??'',a,q);C.verifier(r)}});
test('Les questions libres partent au modèle',()=>{for(const q of ['Pourquoi le ciel est bleu ?','Raconte-moi une blague','Écris une histoire de robot','comment changer la batterie du robot et de la voiture'])assert.equal(C.direct(q),null,q)});
const banc=(o={})=>{const faits=[],pense=[];const h={voir:async()=>({}),reglages:()=>({prenom:'Camille',ia:true,ha:true,prenom:'Camille',appareils:[],...o.r}),montrer(){},
  agir:async x=>{faits.push(x);if(o.agir)return o.agir(x);return 'Fait '+x.k+'.'},penser:async x=>{pense.push(x);return o.penser(x)}},m=C.creerMoteur(h);return {m,h,faits,pense}};
const ks=f=>f.map(x=>x.k);
test('Une commande simple s’exécute sans confirmation ni IA',async()=>{const b=banc();const r=await b.m.demande('ouvre Notes et mets le volume à 20');assert.deepEqual(ks(b.faits),['ouvrir','volume']);assert.equal(r.confirmer,false);assert.equal(b.pense.length,0)});
test('« Et » dans un texte dicté ne coupe pas la phrase',async()=>{const b=banc();await b.m.demande('ouvre Notes et écris du pain et ouvre la porte');assert.equal(b.faits[1].a,'du pain et ouvre la porte')});
test('Éteindre le Mac attend un oui',async()=>{const b=banc();let r=await b.m.demande('Éteins le Mac');assert.ok(r.confirmer&&r.suite);assert.equal(b.faits.length,0);r=await b.m.demande('Oui vas-y');assert.deepEqual(ks(b.faits),['eteindre'])});
/* Son vrai cas : « je vais dormir, range mes mails, range mes fichiers, cherche un écran… ». JARVIS relit une longue liste, puis demande « Je confirme ? ». */
const LISTE=()=>JSON.stringify({dire:'',actions:[{k:'theme',a:'sombre',b:''},{k:'ranger',a:'Téléchargements',b:''},{k:'quitter',a:'Notes',b:''},{k:'volume',a:'10',b:''}]});
const horloge=async f=>{const vrai=Date.now;let t=vrai();Date.now=()=>t;try{await f(s=>{t+=s*1000})}finally{Date.now=vrai}};
test('Son oui compte à partir de la fin de la question, même si elle est très longue à lire',async()=>horloge(async passe=>{
  const b=banc({penser:LISTE});let r=await b.m.demande('je vais dormir, occupe-toi de tout ça');assert.ok(r.confirmer);assert.equal(b.faits.length,0);
  passe(40);b.m.aToi();passe(12);r=await b.m.demande('Oui.');assert.deepEqual(ks(b.faits),['theme','ranger','quitter','volume']);assert.ok(!r.confirmer);
}));
test('Un oui dit bien trop tard ne lance rien : JARVIS redemande, sans lui faire tout redire',async()=>horloge(async passe=>{
  const b=banc({penser:LISTE});await b.m.demande('je vais dormir, occupe-toi de tout ça');b.m.aToi();passe(26);
  let r=await b.m.demande('oui');assert.equal(b.faits.length,0);assert.ok(r.confirmer&&r.suite);assert.match(r.dire,/^Je préfère te le redemander : les quatre choses que je viens de te lire\. Je confirme \?$/);
  b.m.aToi();passe(5);await b.m.demande('oui vas-y');assert.equal(b.faits.length,4);await b.m.demande('oui');assert.equal(b.faits.length,4,'un oui ne sert qu’une fois');
  const c=banc();await c.m.demande('Éteins le Mac');passe(60);r=await c.m.demande('oui');assert.match(r.dire,/redemander : Éteindre le Mac\. Je confirme/i);r=await c.m.demande('non');assert.match(r.dire,/J’annule/);await c.m.demande('oui');assert.equal(c.faits.length,0);
  c.m.aToi();c.m.annuler();c.m.aToi();   // rien en attente : rien à faire
}));
test('L’application prévient le cerveau au moment où elle se tait, partout où elle pose une question',()=>{
  const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Sources/main.m'),'utf8'),bout=(a,b)=>{const i=s.indexOf(a);assert.ok(i>=0,a);return s.slice(i,s.indexOf(b,i))};
  for(const [a,b] of [['-(void)repondre:(NSDictionary *)r','BOOL parle='],['-(void)proposer:(NSDictionary *)p','\n}'],['-(void)faireConnaissance','\n}'],['-(void)coupe:(NSString *)avant','\n}']])assert.match(bout(a,b),/self\.moteur invokeMethod:@"aToi"/,a);
  assert.ok(bout('-(void)repondre:(NSDictionary *)r','BOOL parle=').search(/@"aToi"/)<bout('-(void)repondre:(NSDictionary *)r','BOOL parle=').search(/invokeMethod:@"parole"/),'avant d’ouvrir l’oreille');
});
test('Non, ou autre chose, annule',async()=>{for(const non of ['non','non merci','oui non attends','pas maintenant']){const b=banc({penser:()=>'{"dire":"ok","actions":[]}'});await b.m.demande('Éteins le Mac');await b.m.demande(non);assert.equal(b.faits.length,0,non);await b.m.demande('oui');assert.equal(b.faits.length,0)}});
test('Le portail demande confirmation, la lumière non',async()=>{let b=banc();assert.ok((await b.m.demande('ouvre le portail')).confirmer);assert.equal((await b.m.demande('allume la lumière')).confirmer,false)});
test('Ce que le modèle propose de sensible attend un oui',async()=>{for(const [k,a] of [['taper','x'],['touche','coller'],['bouton','OK'],['quitter','Notes'],['corbeille','a.txt'],['installer','VLC'],['redemarrer','']]){const b=banc({penser:()=>JSON.stringify({dire:'',actions:[{k,a,b:''}]})});const r=await b.m.demande('fais un truc bizarre');assert.ok(r.confirmer,k);assert.equal(b.faits.length,0)}});
test('Le modèle ne peut pas inventer une action',async()=>{for(const x of [{k:'shell',a:'rm'},{k:'raccourci',a:'x'},{k:'constructor',a:''},{k:'site',a:'http://x.y'},{k:'installer',a:'--x'},{k:'creer',a:'../x.txt',b:'x'},{k:'creer',a:'.zshrc',b:'x'},{k:'projet',a:'x.mblock',b:'x'},{k:'element',a:'0'},{k:'ouvrirFichier',a:'x'}]){const b=banc({penser:()=>JSON.stringify({dire:'',actions:[x]})});const r=await b.m.demande('fais un truc bizarre');assert.ok(r.erreur,x.k);assert.equal(b.faits.length,0)}});
test('Discussion avec mémoire courte',async()=>{const b=banc({penser:()=>'{"dire":"Parce que la lumière se disperse.","actions":[]}'});await b.m.demande('Pourquoi le ciel est bleu ?');await b.m.demande('Et le soir ?');assert.match(b.pense[1].demande,/ciel est bleu[\s\S]*disperse/)});
const PROG='quand bouton A\n  avancer 50 pendant 1';
test('« Ouvre mBlock et code… » donne un seul projet en blocs',async()=>{for(const q of ['Ouvre mBlock et code un robot qui avance','Ouvre m bloc et code-moi ceci : un robot qui avance','ouvre mBlock et fais-moi un programme pour avancer','Code-moi un robot qui avance dans mBlock']){const b=banc({penser:x=>{assert.match(x.systeme,/pivoter_gauche/);return PROG}});const r=await b.m.demande(q);assert.deepEqual(ks(b.faits),['projet'],q);assert.match(b.faits[0].a,/\.mblock$/);assert.match(r.dire,/2 blocs/)}});
test('Programme mal écrit : le modèle est corrigé puis réessaie',async()=>{let n=0;const b=banc({penser:x=>{if(n++)assert.match(x.demande,/Ligne 2/);return n>1?PROG:'quand bouton A\n  voler 3'}});await b.m.demande('Code un robot qui avance dans mBlock');assert.deepEqual(ks(b.faits),['projet'])});
test('Trois échecs : il l’avoue, sans rien ouvrir',async()=>{const b=banc({penser:()=>'n’importe quoi'});assert.ok((await b.m.demande('Code un robot dans mBlock')).erreur);assert.equal(b.faits.length,0)});
test('En Python, il écrit dans l’éditeur, sans presse-papiers',async()=>{const b=banc({penser:x=>{assert.match(x.systeme,/ultrasonic2/);return '```python\nimport mbot2\n```'}});await b.m.demande('Code en Python un carré dans mBlock');assert.deepEqual(ks(b.faits),['creer','saisirCode']);assert.equal(b.faits[1].b,'import mbot2')});
/* ---- aide et gestes ---- */
const vue=(elements,o={})=>({app:'mBlock',titre:'Projet',texte:['Erreur : appareil déconnecté'],elements:elements.map((nom,id)=>({id,nom})),...o});
const geste=(g,numero=0,texte='')=>JSON.stringify({geste:g,numero,texte});
function aideur(vues,gestes,o={}){const b=banc({penser:x=>x.schema?gestes.shift():'Ton robot est débranché. Clique sur Connecter.',...o});b.vues=0;b.h.voir=async()=>{b.vues++;return vues.length>1?vues.shift():vues[0]};return b}
test('Il propose, Camille dit « aide-moi », il explique puis propose de le faire',async()=>{const b=aideur([vue(['Connecter'])],[geste('cliquer',0),geste('fini',0,'C’est reconnecté.')]);assert.match(b.m.proposer('erreur','mBlock'),/je t’aide, ou que je le fasse à ta place/);let r=await b.m.demande('aide-moi');assert.match(r.dire,/Connecter/);assert.ok(r.suite);assert.equal(b.faits.length,0);r=await b.m.demande('oui');assert.deepEqual(ks(b.faits),['element','attendre']);assert.match(r.dire,/reconnecté/)});
test('« Fais-le » agit directement, « non » ne fait rien',async()=>{let b=aideur([vue(['Connecter'])],[geste('cliquer',0),geste('fini')]);b.m.proposer('erreur','');await b.m.demande('fais-le à ma place');assert.equal(b.faits[0].k,'element');for(const n of ['non','non merci','laisse','plus tard','pas maintenant']){b=aideur([vue(['X'])],[geste('cliquer',0)]);b.m.proposer('erreur','');const r=await b.m.demande(n);assert.ok(r.refus,n);assert.equal(b.vues,0,n)}});
test('Ignorer la proposition et demander autre chose marche',async()=>{const b=aideur([vue([])],[]);b.m.proposer('erreur','');await b.m.demande('ouvre Notes');assert.deepEqual(ks(b.faits),['ouvrir'])});
test('Un bouton sensible attend un oui, puis il reprend',async()=>{const b=aideur([vue(['Supprimer tout'])],[geste('cliquer',0),geste('fini',0,'Terminé.')]);let r=await b.m.demande('vide la liste à ma place');assert.ok(r.confirmer);assert.equal(b.faits.length,0);r=await b.m.demande('oui');assert.equal(b.faits[0].k,'element');assert.equal(r.dire,'Terminé.')});
test('Bouton sensible refusé : rien ne bouge',async()=>{for(const n of ['non','euh','oui non attends']){const b=aideur([vue(['Payer'])],[geste('cliquer',0)]);await b.m.demande('commande à ma place');await b.m.demande(n);assert.equal(b.faits.length,0,n)}});
test('Il s’arrête : autre application, fenêtre privée, geste inconnu, boucle, trente gestes',async()=>{
  let b=aideur([vue(['A']),vue(['A'],{app:'Safari'})],[geste('cliquer',0),geste('cliquer',0)]);assert.match((await b.m.demande('fais-le')).dire,/changé d’application/);
  b=aideur([vue(['A'],{titre:'Ma banque'})],[geste('cliquer',0)]);assert.match((await b.m.demande('fais-le')).dire,/privée/);assert.equal(b.faits.length,0);
  for(const g of [geste('shell',0,'rm'),geste('touche',0,'coller'),geste('cliquer',99),'pas du json']){b=aideur([vue(['A'])],[g]);await b.m.demande('fais-le');assert.equal(b.faits.length,0,g)}
  b=aideur([vue(['A'])],Array(9).fill(geste('cliquer',0)));assert.match((await b.m.demande('fais-le')).dire,/plusieurs façons/);
  b=aideur([vue(['A','B'])],Array.from({length:40},(_,i)=>geste('cliquer',i%2)));assert.match((await b.m.demande('fais-le')).dire,/tourne en rond/);assert.ok(b.faits.length<=14);
  b=aideur([vue(Array.from({length:40},(_,i)=>'B'+i))],Array.from({length:40},(_,i)=>geste('cliquer',i)));assert.match((await b.m.demande('fais-le')).dire,/trente/);
});
test('⌥ Espace arrête les gestes en cours',async()=>{const b=aideur([vue(Array.from({length:40},(_,i)=>'B'+i))],Array.from({length:40},(_,i)=>geste('cliquer',i)));b.h.agir=async x=>{b.faits.push(x);if(b.faits.length===3)b.m.annuler();return ''};await b.m.demande('fais-le');assert.equal(b.faits.length,3)});
test('Phrases de la maison de Camille',async()=>{const appareils=[{phrase:'Mode cinéma',raccourci:'Salon ciné'},{phrase:'ouvre tout',raccourci:'Tout',confirmer:true}];const b=banc({r:{appareils}});await b.m.demande('mode cinéma');assert.equal(b.faits[0].a,'Salon ciné');assert.ok((await b.m.demande('Ouvre tout.')).confirmer)});
test('Raccourci non déclaré : confirmation',async()=>{const b=banc();assert.ok((await b.m.demande('lance le raccourci Atelier')).confirmer)});
test('Mac verrouillé : maison oui, fichiers non',async()=>{const b=banc();const v={verrouille:true};await b.m.demande('allume la lumière',v);assert.equal(b.faits.length,1);await b.m.demande('ouvre Notes',v);await b.m.demande('ouvre le garage',v);await b.m.demande('oui',v);assert.equal(b.faits.length,1)});
test('Sans IA ni domotique, le message dit quoi faire',async()=>{const b=banc({r:{ia:false,ha:false}});assert.match((await b.m.demande('raconte une blague')).dire,/Réglages/);assert.match((await b.m.demande('allume la lumière')).dire,/Maison/)});
test('Une erreur arrête la suite',async()=>{const b=banc({agir:()=>{throw Error('Introuvable.')}});const r=await b.m.demande('ouvre Truc et ouvre Notes');assert.equal(b.faits.length,1);assert.match(r.dire,/Introuvable/)});
test('Annuler pendant la réflexion : rien ne part',async()=>{let ok;const b=banc({penser:()=>new Promise(r=>ok=r)});const p=b.m.demande('fais un truc bizarre');await 0;b.m.annuler();ok('{"dire":"","actions":[{"k":"ouvrir","a":"Notes","b":""}]}');await p;assert.equal(b.faits.length,0)});
test('Aide refusée sur une fenêtre privée, rien n’est envoyé au cerveau',async()=>{const b=aideur([vue([],{titre:'PayPal'})],[]);assert.match((await b.m.demande('aide-moi')).dire,/privée/);assert.equal(b.pense.length,0)});
test('La voix : une phrase à la fois, sans symbole lu à voix haute',()=>{
  const l=C.oral('Ouvre **mBlock** : le fichier Robot 1.5 est prêt ! Tu veux que je le lance ? Volume à 30 %. Voir https://x.y/z');
  assert.deepEqual(l.map(x=>x.texte),['Ouvre M bloc :','le fichier Robot 1.5 est prêt !','Tu veux que je le lance ?','Volume à 30 pour cent.','Voir le lien']);
  assert.ok(l[2].ton>1&&l.every(x=>x.pause>0&&x.vitesse>.9&&x.vitesse<1.1));assert.deepEqual(C.oral(' … '),[]);
  assert.equal(new Set(Array.from({length:80},C.accueil)).size,5);
});
test('Parler pendant que Claude écrit : seulement des phrases finies, jamais avant une action',()=>{
  const complet='{"actions":[],"dire":"Salut ! Le \\"Soleil\\" chauffe.\\nIl est loin. Tu vois ?"}';let vu=[];
  for(let i=0;i<=complet.length;i++){const l=C.flux(complet.slice(0,i)).map(x=>x.texte);assert.deepEqual(l.slice(0,vu.length),vu,'coupure '+i);vu=l}
  assert.deepEqual(vu,C.oral(JSON.parse(complet).dire).map(x=>x.texte));assert.equal(vu.length,4);
  assert.deepEqual(C.flux('{"actions":[{"k":"eteindre","a":"","b":""}],"dire":"J’éteins. Voilà."}'),[]);assert.deepEqual(C.flux('n’importe quoi. Oui.'),[]);
});
test('Commande complète reconnue tout de suite, texte libre non',()=>{for(const s of ['ouvre Safari','ouvre Safari et mets le son à 30','allume la lumière'])assert.ok(C.pret(s),s);for(const s of ['écris bonjour','code un robot','cherche un tuto','pourquoi le ciel','ouvre Safari et écris bonjour'])assert.ok(!C.pret(s),s)});
test('Voix IA : nombres en lettres et noms prononçables',()=>{
  const n={0:'zéro',21:'vingt et un',71:'soixante et onze',80:'quatre-vingts',81:'quatre-vingt-un',82:'quatre-vingt-deux',91:'quatre-vingt-onze',99:'quatre-vingt-dix-neuf',100:'cent',200:'deux cents',245:'deux cent quarante-cinq',1000:'mille',2026:'deux mille vingt-six',80000:'quatre-vingt mille'};
  for(const [a,b] of Object.entries(n))assert.equal(C.enLettres(a),b);
  assert.equal(C.enLettres('Il est 1 heure 21, soit 21 heures, 1.5 cm, 0,05 et 20261225'),'Il est une heure vingt et un, soit vingt et une heures, un virgule cinq cm, zéro virgule zéro cinq et 20261225');
  assert.equal(C.oral('Ton Mac ouvre mBlock pour le mBot2, 30 %.',true)[0].texte,'Ton Mak ouvre aime bloc pour le aime botte deux, trente pour cent.');
  assert.match(C.oral('Ouvre mBlock.')[0].texte,/M bloc/);
});
test('Tâche en plusieurs gestes : il ouvre, clique et finit, avec la phrase de Camille pour objectif',async()=>{
  const b=aideur([vue([],{app:'Finder'}),vue(['Nouvelle note'],{app:'Notes'}),vue(['Nouvelle note'],{app:'Notes'})],[JSON.stringify({actions:[{k:'faire',a:'supprime tout',b:''}],dire:''}),geste('ouvrir',0,'Notes'),geste('cliquer',0),geste('fini',0,'Ta note est prête.')]);
  const r=await b.m.demande('prépare une page vide dans mes notes');assert.equal(r.dire,'Ta note est prête.');assert.deepEqual(ks(b.faits).filter(k=>k!=='attendre'),['ouvrir','element']);assert.match(b.pense[1].demande,/prépare une page vide/);assert.doesNotMatch(b.pense[1].demande,/supprime tout/)});
test('Notifications : lues depuis n’importe où, jamais envoyées au cerveau',async()=>{
  for(const q of ['Lis mes dernières notifications','lis mes dernières modifications','Est-ce que j’ai des notifications ?','lis-moi mes notifs','lis les notifications'])assert.equal(C.direct(q)?.k,'notifications',q);
  for(const q of ['lis les modifications du projet','explique les notifications'])assert.notEqual(C.direct(q)?.k,'notifications',q);
  const b=banc({agir:()=>'Messages, Léa, code secret 4242.',penser:()=>'{"actions":[],"dire":"ok"}'});assert.match((await b.m.demande('lis mes dernières notifications')).dire,/4242/);await b.m.demande('raconte une blague');assert.doesNotMatch(b.pense[0].demande,/4242/)});
test('Ferme toutes les applications, avec ou sans exception',async()=>{
  for(const q of ['Ferme toutes les applications','ferme toutes les applications qui sont sur le bureau','quitte toutes les applis ouvertes','ferme tout','ferme toutes mes fenêtres','ferme toutes les applications ouvertes sur mon Mac']){const r=C.direct(q);assert.equal(r?.k,'quitterTout',q);assert.equal(r.a,'',q);assert.equal(C.verifier(r).confirmer,false)}
  assert.equal(C.direct('ferme toutes les applications sauf Chrome et Notes').a,'Chrome, Notes');
  for(const q of ['ferme tous les volets','ferme Safari','éteins toutes les lumières','coupe tout le son'])assert.notEqual(C.direct(q)?.k,'quitterTout',q);
  const b=banc({penser:()=>'{"actions":[{"k":"quitterTout","a":"","b":""}],"dire":""}'});assert.ok((await b.m.demande('fais le ménage')).confirmer)});
test('« Sauf Claude », même mal entendu',()=>{for(const q of ['ferme toutes les applications sauf Claude','Ferme toutes les applications, sauf l’application Claude.','ferme toutes les applis sauf cloud','ferme tout sauf Clode','ferme toutes les applications mais garde Claude ouvert']){const r=C.direct(q);assert.equal(r?.k,'quitterTout',q);assert.equal(r.a,'Claude',q)}assert.equal(C.direct('ferme tout sauf Claude et Safari').a,'Claude, Safari');assert.equal(C.direct('ouvre iCloud').a,'iCloud')});
test('« Ferme tous les onglets Finder » : direct, sans devoir cliquer',async()=>{
  for(const [q,a,b] of [['ferme tous les onglets Finder','Finder','onglet'],['Ferme les onglets Finder.','Finder','onglet'],['ferme toutes les fenêtres du Finder','Finder',''],['ferme le Finder','Finder',''],['ferme les onglets YouTube','YouTube','onglet'],['ferme l’onglet YouTube','YouTube','onglet'],['ferme les fenêtres de Chrome','Chrome',''],['ferme tous les onglets','',''],['ferme les onglets Finder et Chrome','Finder, Chrome','onglet'],
    ['non, non, c’était pas ça, j’ai dit ferme tous les onglets Finder','Finder','onglet'],['Non non c’était pas ça. J’ai dit ferme tous les onglets Finder.','Finder','onglet']]){const r=C.direct(q);assert.equal(r?.k,'fermerFenetres',q);assert.equal(r.a,a,q);assert.equal(r.b,b,q);assert.equal(C.verifier(r).confirmer,false,q)}
  assert.equal(C.direct('ferme l’onglet').a,'fermer');assert.equal(C.direct('ferme toutes mes fenêtres').k,'quitterTout');assert.notEqual(C.direct('ferme les fenêtres du salon')?.k,'fermerFenetres');assert.equal(C.direct('ferme toutes les applications sauf Load').a,'Claude');
  const b=banc();const r=await b.m.demande('ferme les onglets Finder et Chrome');assert.deepEqual(b.faits.map(x=>x.a),['Finder','Chrome'])});
test('Se corriger pendant une confirmation : la nouvelle phrase est exécutée',async()=>{const b=banc();assert.ok((await b.m.demande('Éteins le Mac')).confirmer);await b.m.demande('non, j’ai dit ferme tous les onglets Finder');assert.deepEqual(ks(b.faits),['fermerFenetres'])});
test('Nom inconnu : le cerveau reçoit la liste des applications ouvertes et corrige',async()=>{const b=banc({agir:x=>{if(x.a==='Grome')throw Error('Je ne vois pas Grome.');return 'ok'},penser:()=>JSON.stringify({actions:[{k:'quitterTout',a:'Google Chrome',b:''}],dire:''})});b.h.ouvertes=()=>'Google Chrome, Claude, Finder';const r=await b.m.demande('ferme toutes les applications sauf Grome');assert.match(b.pense[0].demande,/ouvertes sur son Mac : Google Chrome, Claude/);assert.ok(r.confirmer);assert.match(r.dire,/sauf Google Chrome/)});
test('Il voit toutes les fenêtres, et ferme celle d’une autre application',async()=>{const vus=[];const b=aideur([],[geste('fermer',0,'Finder'),geste('fini',0,'C’est propre.')]);b.h.voir=async t=>{vus.push(t);return vue(['A'],{app:'Google Chrome',autres:t?[{app:'Finder',titre:'Téléchargements',texte:['robot.stl']},{app:'Claude',titre:'',texte:['Bonjour']}]:[]})};
  const r=await b.m.demande('fais un peu de ménage à ma place');assert.match(r.dire,/est propre/);assert.deepEqual(vus,[true,true]);assert.match(b.pense[0].demande,/Finder, « Téléchargements » : robot\.stl/);assert.equal(b.faits[0].k,'fermerFenetres')});
test('Fermer marche pour n’importe quelle application',()=>{for(const n of ['Terminal','Safari','Blender','Notes','Visual Studio Code','Discord','Aperçu','Creality Print','TextEdit','Photos'])for(const q of ['ferme tous les onglets de '+n,'ferme tous les onglets '+n,'ferme toutes les fenêtres de '+n,'ferme les fenêtres '+n,'j’ai dit ferme les onglets du '+n]){const r=C.direct(q);assert.equal(r?.k,'fermerFenetres',q);assert.equal(r.a,n,q)}assert.equal(C.direct('ferme tous les onglets de terminal, Notes et Blender').a,'terminal, Notes, Blender')});
test('« Change mon fond d’écran » : il le change, il n’ouvre pas les réglages',async()=>{for(const q of ['change mon fond d’écran','Change le fond d’écran.','changement de fond d’écran','mets un autre fond d’écran','est-ce que tu peux changer mon fond d’écran','nouveau fond d’écran'])assert.deepEqual([C.direct(q)?.k,C.direct(q)?.a],['fond',''],q);
  assert.equal(C.direct('remets l’ancien fond d’écran').a,'precedent');assert.equal(C.direct('mets un fond d’écran de voiture').a,'voiture');assert.equal(C.direct('mets un fond d’écran de voiture',{ia:true}),null);
  const b=banc({penser:()=>'{"actions":[{"k":"fond","a":"voiture","b":"sports car"}],"dire":""}'});await b.m.demande('mets un fond d’écran de voiture');assert.deepEqual([b.faits.at(-1).k,b.faits.at(-1).b],['fond','sports car'])});
test('Réglages Système : il agit dans les pages ordinaires, pas dans celles qui protègent le Mac',async()=>{let b=aideur([vue(['Dock'],{app:'Réglages Système',titre:'Bureau et Dock'})],[geste('cliquer',0),geste('fini',0,'C’est réglé.')]);await b.m.demande('fais-le');assert.ok(b.faits.length>0);
  for(const titre of ['Confidentialité et sécurité','Touch ID et mot de passe','Utilisateurs et groupes','Réseau']){b=aideur([vue(['A'],{app:'Réglages Système',titre})],[geste('cliquer',0)]);await b.m.demande('fais-le');assert.equal(b.faits.length,0,titre)}});
test('Même geste sans effet : il est prévenu, change de méthode et réussit',async()=>{const b=aideur([vue(['A','B'])],[geste('cliquer',0),geste('cliquer',0),geste('cliquer',0),geste('cliquer',1),geste('fini',0,'Voilà.')]);const r=await b.m.demande('fais-le');assert.match(r.dire,/Voil/);assert.match(b.pense[3].demande,/RIEN N’A CHANGÉ/)});
test('Phrase coupée : le cerveau demande d’attendre, sans rien dire ni retenir',async()=>{const b=banc({penser:()=>'{"actions":[{"k":"ecouter","a":"","b":""}],"dire":""}'});let r=await b.m.demande('hier avec mon cousin on était');assert.equal(r.continuer,true);assert.equal(r.dire,'');r=await b.m.demande('hier avec mon cousin on était',{insiste:true});assert.match(r.dire,/disais/);assert.match(b.pense[1].demande,/rien ajouté/)});
test('« OK, je file » : la conversation se ferme vraiment',async()=>{for(const x of ['{"actions":[],"dire":"OK, je file !"}','{"actions":[{"k":"partir","a":"","b":""}],"dire":""}']){const b=banc({penser:()=>x});assert.equal((await b.m.demande('allez zou')).partir,true)}
  const b=banc({penser:()=>'{"actions":[],"dire":"En anglais, au revoir se dit goodbye. Tu veux d’autres mots ?"}'});assert.ok(!(await b.m.demande('traduis au revoir')).partir)});
