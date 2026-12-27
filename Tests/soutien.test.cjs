/* Le code reçu par mail, la confidence, le point du soir et l'oral blanc : ce que le code décide seul. Aucun mail n'est lu, aucune IA n'est appelée. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../Cerveau/soutien.js'),lire=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const T=new Date(2026,11,26,15,0).getTime(),MIN=60e3,mail=(id,de,sujet,texte,min=1)=>({id,de,sujet,texte,date:T-min*MIN});
const page=(titre,...texte)=>({app:'Safari',titre,texte});
const DEMANDE=page('Se connecter à Pronote','Pronote','Entrez le code envoyé à votre adresse e-mail','Code à 6 chiffres');

/* ---------- le code ---------- */
test('Une page qui attend un code est reconnue, une page ordinaire non',()=>{
  for(const v of [DEMANDE,page('Canva','Saisissez le code','envoyé à c•••@exemple.fr'),page('GitHub','Device verification','We just sent your verification code to your email address'),page('Éduscol','Code de vérification','Un mail vous a été envoyé')])assert.equal(S.demande(v),true,v.titre);
  for(const v of [page('Recette','Gâteau au yaourt','Mélanger la farine'),page('Cours','Le code de Vigenère','Un code secret du seizième siècle'),page('Scratch','Code','Costumes','Sons'),page('Réglages'),null,{}])assert.equal(S.demande(v),false,JSON.stringify(v));
});
test('Une banque, un paiement, une messagerie, un mot de passe ou la navigation privée : JARVIS ne regarde pas',()=>{
  for(const t of ['Crédit Agricole - Connexion','PayPal','Paiement sécurisé','3-D Secure','Boursorama','WhatsApp','Boîte de réception - Gmail','Mots de passe','Doctolib','impots.gouv.fr','ameli','Connexion — Navigation privée','Binance'])assert.equal(S.permise(t),false,t);
  for(const t of ['Se connecter à Pronote','Canva','GitHub'])assert.equal(S.permise(t),true,t);
  assert.equal(S.demande(page('Connexion','Votre banque','Entrez le code de vérification')),false,'le mot peut être dans la page');assert.equal(S.demande(page('Vérification','Validez votre paiement','Entrez le code')),false);
});
test('Un code envoyé par SMS ou par une application n’est pas cherché dans les mails',()=>{
  assert.equal(S.demande(page('Connexion','Entrez le code envoyé par SMS')),false);assert.equal(S.demande(page('Connexion','Entrez le code de votre application d’authentification (Authenticator)')),false);assert.equal(S.demande(page('Connexion','Entrez le code envoyé par SMS ou par e-mail')),true);
});
test('Dans un mail, le bon nombre : pas une année, un prix, une heure ou un téléphone',()=>{
  for(const [t,c] of [['Votre code de vérification est 482 913. Il expire dans 10 minutes.','482913'],['Code : 7741','7741'],['© 2026 Exemple. Ton code : 558201','558201'],['Your verification code is G7K2Q9','G7K2Q9'],['Il expire dans 15 minutes. Voici ton code de connexion\n\n90 21 34\n\nou 902134','902134'],['Voici ton code : https://a.fr/123456 puis 334455','334455'],['Commande 88213, total 4500 €',''],['Le code de la route change en 2027',''],['Rendez-vous à 1430',''],['',''],[null,'']])assert.equal(S.codeDans(t),c,String(t));
});
test('Le bon mail : celui du site ouvert, récent, et jamais deviné',()=>{
  const l=[mail(1,'Pronote <no-reply@pronote.fr>','Ton code','Code : 482913'),mail(2,'Canva <no-reply@canva.com>','Code','Votre code : 110022')];
  assert.equal(S.trouver(l,DEMANDE,T).code,'482913');assert.equal(S.trouver(l,page('Autre site','Entrez le code envoyé par e-mail'),T),null,'deux codes, aucun ne correspond : on se tait');
  const seul=S.trouver([l[1]],page('Autre site','Entrez le code'),T);assert.equal(seul.code,'110022');assert.equal(seul.sur,false);assert.match(S.direCode(seul),/vérifie que c’est bien le site ouvert/);
  assert.equal(S.trouver([mail(3,'Pronote <a@pronote.fr>','Code','Code : 482913',14)],DEMANDE,T),null,'trop vieux');assert.equal(S.trouver(l,DEMANDE,T,new Set([1])).code,'110022');assert.equal(S.trouver([mail(4,'BNP Paribas <a@bnp.fr>','Votre code','Code : 482913')],page('X','Entrez le code'),T),null,'une banque : jamais');
  assert.equal(S.trouver(null,DEMANDE,T),null);const d=S.direCode(S.trouver(l,DEMANDE,T));assert.match(d,/^Ton code pour Pronote : 482913\. Je répète : 4, 8, 2, 9, 1, 3\./);assert.match(d,/Ne le donne à personne/);
});
test('Le script qui relève les mails récents : les derniers seulement, sans rien marquer ni envoyer',()=>{
  const m=lire('Sources/Intendant.m'),i=m.indexOf('RECENTS=@'),code=[...m.slice(i,m.indexOf(';\n',i)).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>x[1]).join('').replace(/\\"/g,'"').replace(/\\n/g,'\n').replace(/\\\\/g,'\\');assert.ok(i>0&&code.length>200);
  assert.doesNotMatch(code,/\.send\(|readStatus\s*=|delete|flagIndex\s*=|move\(/);
  const vrais=[[1,1],[2,5],[3,40]].map(([id,min])=>({id,d:Date.now()-min*MIN}));let releves=0,filtre=null;
  const messages={whose(f){filtre=f;const l=vrais.filter(x=>x.d>+f.dateReceived._greaterThan),q=l.map(x=>({sender:()=>'a@b.fr',subject:()=>'Sujet '+x.id,content:()=>'Code : 48291'+x.id}));q.id=()=>l.map(x=>x.id);q.dateReceived=()=>l.map(x=>new Date(x.d));return q}};
  const faire=comptes=>vm.runInNewContext('('+code+')',{Application:()=>({accounts:{length:comptes},checkForNewMail(){releves++},inbox:{messages}}),Date,JSON,Math,String})(['10']),r=JSON.parse(faire(1));
  assert.equal(releves,1);assert.ok(filtre.dateReceived._greaterThan instanceof Date);assert.deepEqual(r.mails.map(x=>x.id),[1,2],'le plus récent d’abord, et pas celui d’il y a quarante minutes');assert.deepEqual(JSON.parse(faire(0)),{comptes:0,mails:[]});assert.ok(r.mails.every(x=>x.de&&x.sujet&&/Code/.test(x.texte)&&x.date>0));
});

/* ---------- la confidence ---------- */
test('Une confidence est reconnue ; un ordre qui parle de stress n’en est pas une',()=>{
  for(const s of ['je suis stressée en ce moment','j’en peux plus de ce collège','je suis nulle','je suis très triste','je me sens seule','je craque','fais-moi une pause'])assert.equal(S.confidence(s),true,s);
  for(const s of ['mets la musique en pause','mets une chanson, je suis triste','prépare un mail pour dire que je suis débordée','je suis perdue dans ce logiciel','cherche des idées contre le stress des élèves','il fait beau','un exercice de respiration pour mes élèves'])assert.equal(S.confidence(s),false,s);
});
test('Les mots les plus graves : de vrais numéros, tout de suite, et pas de fausse alerte',()=>{
  assert.match(S.urgence('j’ai envie de mourir'),/31 14/);assert.match(S.urgence('je veux en finir'),/31 14/);assert.match(S.urgence('mon mari me frappe'),/17.*114.*39 19/);
  for(const s of ['je vais mourir de rire','je veux en finir avec ce dossier','je vais me tuer à la tâche','j’ai envie de dormir','je veux tuer le temps','parle-moi du suicide dans Roméo et Juliette'])assert.equal(S.urgence(s),'',s);
});

/* ---------- le point du soir ---------- */
test('Le point du soir : ce qui est fait, demain, et une pause si la journée est pleine',()=>{
  const j=new Date(2026,11,27).getTime(),ev=(titre,h,d=1)=>({titre,debut:j+h*3600e3,fin:j+(h+d)*3600e3,jour:false});
  const vide=S.soir({maintenant:T});assert.match(vide,/Demain, tu n’as rien de prévu/);assert.match(vide,/Profite de ta soirée/);
  const plein=S.soir({maintenant:T,evenements:[ev('Cours',8,4),ev('Conseil',13,1),ev('Réunion',14,2),ev('Parents',17,1)],creations:['Fiche laïcité','Menus','Budget'],attendent:2});
  assert.match(plein,/a fini 3 choses pour toi : Fiche laïcité et Menus, et le reste est rangé/);assert.match(plein,/2 réponses attendent ton accord/);assert.match(plein,/commences par Cours à 8 h, et tu as 4 rendez-vous/);assert.match(plein,/ajoute une pause demain à 12 h/);assert.ok(plein.length<600,'une minute, pas plus');
  assert.equal(S.pauseLibre([{debut:j+9*3600e3,fin:j+18*3600e3}],j),0,'aucune place : il n’en invente pas');
});

/* ---------- l'oral blanc ---------- */
test('« Fais-moi passer un oral blanc », avec ou sans sujet, et « fin de l’oral »',()=>{
  assert.deepEqual(S.oralDit('fais-moi passer un oral blanc'),{sujet:''});assert.equal(S.oralDit('Lance un oral blanc sur le climat scolaire').sujet,'le climat scolaire');assert.ok(S.oralDit('faux oral'));
  for(const s of ['prépare un oral de français pour mes élèves','un article sur l’oral','le jury de Cannes'])assert.equal(S.oralDit(s),null,s);
  for(const s of ['fin de l’oral','stop','c’est fini','donne-moi le bilan'])assert.equal(S.finOral(s),true,s);for(const s of ['à la fin de l’année scolaire je réunis l’équipe','je finis mes phrases','il faut arrêter le harcèlement'])assert.equal(S.finOral(s),false,s);
  assert.match(S.JURY,/N'invente jamais un texte officiel/);assert.match(S.JURY,/DONNÉE/);assert.match(S.BILAN,/Pas de note, pas de pronostic/);assert.match(S.MIEUX,/ne l'exécute pas/);
});
