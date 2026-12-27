/* Les sites que les petites IA lisent avec leur navigateur : le catalogue, ceux qu'on crée, ce qu'on retient d'une page. Aucun site n'est contacté. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../Cerveau/sites.js'),J=require('../Cerveau/ajouts.js'),E=require('../Cerveau/equipe.js'),K=require('../Cerveau/chef.js'),lireF=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const T0=new Date(2026,11,26,8,0).getTime(),attendre=(n=20)=>new Promise(r=>setTimeout(r,n)),G=id=>S.duCatalogue(id);

test('Le catalogue : que des adresses sûres, chacune avec son trou ou une page fixe',()=>{
  assert.ok(S.CATALOGUE.length>=20);assert.equal(new Set(S.CATALOGUE.map(c=>c.id)).size,S.CATALOGUE.length);
  for(const c of S.CATALOGUE){assert.equal(S.modele(c.url),c.url,c.nom);assert.ok(c.nom&&c.dit&&c.pour.length,c.id);const u=S.adresse(c,'l’éléphant & "2=3"');assert.doesNotMatch(u,/\{|[ "’]/,c.nom);assert.match(u,/^https:\/\//)}
  for(const id of ['google','perplexity','duckduckgo','qwant','canva','eduscol','geogebra'])assert.ok(G(id),id);assert.ok(S.CATALOGUE.filter(c=>c.moteur).length>=5);
  for(const c of S.CATALOGUE)assert.deepEqual([S.outil(c).sorte,S.outil(c).oui],['lecture',true],'il ne fait que lire');
});
test('Créer son site : on colle l’adresse d’une recherche « essai »',()=>{
  assert.equal(S.modele('https://www.exemple.fr/recherche?q=essai&page=1'),'https://www.exemple.fr/recherche?q={recherche}&page=1');assert.equal(S.modele('https://www.exemple.fr/chercher/essai'),'https://www.exemple.fr/chercher/{recherche}');assert.equal(S.modele('https://www.exemple.fr/actus#haut'),'https://www.exemple.fr/actus');
  for(const s of ['','http://www.exemple.fr','javascript:alert(1)','https://localhost/x','https://192.168.1.1/','https://{recherche}.fr/','https://www.exemple.fr/?token=abc','https://u:p@www.exemple.fr/','file:///etc/passwd'])assert.throws(()=>S.modele(s),Error,s);
  assert.equal(S.modele('https://www.exemple.fr/recherche?keyword=essai&keywordType=tout'),'https://www.exemple.fr/recherche?keyword={recherche}&keywordType=tout','un mot-clé n’est pas une clé');for(const s of ['https://a.fr/?api_key=12&q=essai','https://a.fr/?q=essai&access_token=x','https://a.fr/?q=essai&sessionId=9'])assert.throws(()=>S.modele(s),/clé|session/,s);
  assert.equal(S.lireModele('zut'),'');
});
test('D’une page : le texte et les bons liens, jamais une consigne cachée',()=>{
  const g=G('google'),x=S.lire({url:'https://www.google.com/search?q=a',code:200,titre:'a',texte:'Des résultats\u200b\n\n\n'+'mot '.repeat(500),liens:[{t:'Le brevet sur Éduscol',u:'https://www.google.com/url?url=https%3A%2F%2Feduscol.education.gouv.fr%2Fbrevet&x=1'},{t:'Images de brevet',u:'https://www.google.com/images'},{t:'court',u:'https://a.fr'},{t:'Le brevet, encore une fois',u:'https://eduscol.education.gouv.fr/brevet'},{t:'Un piège bien nommé',u:'javascript:alert(1)'}]},g);
  assert.deepEqual(x.liens.map(l=>l.url),['https://eduscol.education.gouv.fr/brevet'],'un moteur mène ailleurs, sans doublon');assert.doesNotMatch(x.texte,/\u200b|\n\n/);assert.equal(x.souci,'');
  const y=S.lire({url:'https://www.leboncoin.fr/',code:200,texte:'a '.repeat(900),liens:[{t:'Une annonce de vélo',u:'https://www.leboncoin.fr/ad/1'},{t:'Une publicité ailleurs',u:'https://pub.example.com/x'}]},{nom:'Leboncoin',url:'https://www.leboncoin.fr/'});assert.deepEqual(y.liens.map(l=>l.url),['https://www.leboncoin.fr/ad/1'],'un site mène à ses propres pages');
});
test('Un site qui bloque : dit franchement, et jamais contourné',()=>{
  const g=G('google'),souci=(url,texte,code=200)=>S.lire({url,texte,code,liens:[]},g).souci;
  assert.equal(souci('https://consent.google.com/m','Avant d’accéder à Google'),'cookies');assert.equal(souci('https://www.google.com/sorry/index','x'),'robot');assert.equal(souci('https://www.google.com/x','Confirme que tu n’es pas un robot'),'robot');assert.equal(souci('https://www.google.com/x','Refusé',403),'robot');assert.equal(souci('https://www.instagram.com/accounts/login/','Connexion'),'compte');assert.equal(souci('https://www.google.com/x',''),'vide');
  assert.match(S.direSouci(g,'robot'),/Je ne contourne pas ça/);assert.match(S.direSouci(g,'cookies'),/choisis toi-même/);assert.equal(S.direSouci(g,'toString'),'');
  assert.equal(S.lire(null,g).souci,'vide');assert.deepEqual(S.lire({liens:'x',texte:5},g).liens,[]);
});
test('Plusieurs moteurs : le premier de chacun, puis le deuxième, sans répéter une page',()=>{
  const l=(nom,...u)=>({nom,liens:u.map(x=>({titre:'t'+x,url:'https://'+x+'.fr/'}))});assert.deepEqual(S.melanger([l('Google','a','b','c'),l('Qwant','b','d')]).map(x=>x.moteur+':'+x.titre),['Google:ta','Qwant:tb','Qwant:td','Google:tc']);assert.equal(S.melanger([l('G',...'abcdefgh')],3).length,3);assert.deepEqual(S.melanger([]),[]);
});

/* ---------- dans l'équipe ---------- */
const RAPPORT=JSON.stringify({titre:'Vélos',resume:'Un bon vélo coûte 300 euros.',points:[{titre:'Prix',texte:'300 euros.',preuves:[{n:1,citation:'Un bon vélo coûte environ 300 euros en magasin'}],desaccord:''}],manque:[]});
function monde(moteurs,site={}){
  const faits=[],pense=[],dits=[],c={s:''},reg={ia:true,web:false,equipe:true,nuit:true,budget:'normal',matin:false,facteur:false,messages:false,agenda:false,rangeur:false,gardien:false,libre:false,chercheur:true,createur:true};
  const h={reglages:()=>reg,dire:s=>dits.push(s),garder:s=>{c.s=s},memoire:()=>c.s,change(){},async agir(x){faits.push(x);if(x.k==='siteLire'){const e=site[x.b]||site['*'];return JSON.stringify(e?e(x.a):{url:x.a,titre:'r',code:200,texte:'Résultats. '.repeat(200),liens:[1,2,3,4].map(n=>({t:'Un vélo, page '+n,u:'https://velo'+n+'.fr/x'}))})}if(x.k==='pageLire')return JSON.stringify({url:x.a,code:200,type:'text/html',html:'<title>Vélo</title><main><p>'+'Un bon vélo coûte environ 300 euros en magasin cette année. '.repeat(9)+'</p></main>',tronque:false});return ''},
    async penser(d){pense.push(d);if(d.schema?.properties?.pages)return JSON.stringify({questions:['?'],pages:[{url:'https://velo1.fr/x',pourquoi:'y'}]});return d.agent==='chercheur'?RAPPORT:'{"mot":"Seule.","choix":"seule"}'}};
  const q=E.creerEquipe(h);for(const m of moteurs)q.ajouter(JSON.stringify({site:{cat:m,groupe:'chercheurs',oui:true}}));q.tour(T0);return {q,faits,pense,dits,c,reg};
}
test('Le Chercheur interroge les moteurs choisis, lit les pages lui-même et ne demande rien à la recherche de Claude',async()=>{
  const b=monde(['google','qwant']);b.q.mission('cherche le prix d’un vélo','chercheur');await attendre(60);const l=b.faits.filter(x=>x.k==='siteLire').map(x=>S.siteDe(x.a));
  assert.deepEqual([...new Set(l)].sort(),['google.com','qwant.com']);assert.ok(b.faits.some(x=>x.k==='pageLire'),'il lit la page choisie');assert.ok(!b.pense.some(x=>x.web));assert.match(b.q.etat().creations[0].titre,/Vélos/);
});
test('Un moteur bloqué ne bloque pas l’autre, et la fenêtre dit quoi faire',async()=>{
  const b=monde(['google','qwant'],{'{"site":"google.com"}':u=>({url:'https://www.google.com/sorry/index',code:429,texte:'unusual traffic',liens:[]})});b.q.mission('cherche le prix d’un vélo','chercheur');await attendre(60);
  assert.equal(b.q.etat().creations.length,1);const x=b.q.etat().ajouts.bloques;assert.equal(x.length,1);assert.equal(x[0].nom,'Google');assert.match(x[0].dit,/ouvre leur navigateur et réponds toi-même/);
});
test('Aucun moteur, et la recherche de Claude éteinte : il le dit, et n’invente rien',async()=>{
  const b=monde([]);assert.equal(b.q.peutChercher(),false);const d=b.q.mission('cherche le prix d’un vélo','chercheur');await attendre(40);assert.equal(b.q.etat().creations.length,0);assert.ok(!b.faits.some(x=>x.k==='siteLire'),d);
});
test('Les ajouts : allumer, éteindre, quatre moteurs au plus, et un site à soi',()=>{
  let a=J.lire({});let n=0;const f=p=>{a=J.changer(a,p,'abcd'+n++).etat};for(const id of ['google','duckduckgo','qwant','ecosia'])f({site:{cat:id,groupe:'chercheurs',oui:true}});assert.equal(J.moteurs(a,'chercheur').length,4);
  f({site:{cat:'google',groupe:'chercheurs',oui:false}});assert.ok(!J.moteurs(a,'chercheur').some(c=>c.cat==='google'));f({nouveauSite:{nom:'Mon journal',url:'https://www.exemple.fr/recherche?q=essai',groupes:['createurs']}});
  const d=J.decrire(a);assert.ok(d.connecteurs.some(c=>c.nom==='Mon journal'));assert.throws(()=>f({site:{cat:'zut',groupe:'chercheurs',oui:true}}));assert.throws(()=>f({site:{cat:'google',groupe:'zut',oui:true}}));assert.throws(()=>f({nouveauSite:{nom:'x',url:'http://a.fr',groupes:[]}}));
});
