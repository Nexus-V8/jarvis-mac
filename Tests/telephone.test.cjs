/* L’iPhone : un deuxième fil de discussion, la même mémoire, et des projets qui continuent. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {creerMoteur,direct}=require('../Cerveau/cerveau.js'),{creerEquipe}=require('../Cerveau/equipe.js'),M=require('../Cerveau/messagerie.js');
const pause=(n=3)=>new Promise(r=>setTimeout(r,n));
function monde(o={}){
  const disque={s:''},carnet={s:''},faits=[],pense=[],dits=[],partage={n:0},ateliers={...o.fichiers};
  const agir=async d=>{faits.push(d);if(o.agir){const r=o.agir(d);if(r!==undefined)return r}if(d.k==='creation'){ateliers[d.a]=d.b;return d.a}if(d.k==='lireCreation'){if(!ateliers[d.a])throw Error('absent');return ateliers[d.a]}if(d.k==='agenda')return '{"evenements":[]}';if(d.k==='repertoire')return JSON.stringify({im:{etat:'ok',l:[{chat:'any;-;+33639981111',groupe:0,titre:'',de:'+33639981111',date:Date.now()}]},wa:{etat:'absent'},noms:{'+33639981111':'Léa'},contacts:[]});if(d.k==='envoyerMessage')return 'C’est envoyé.';return ''};
  const penser=async d=>{pense.push(d);const r=o.penser?.(d);if(r!==undefined)return typeof r==='string'?r:JSON.stringify(r);return JSON.stringify(d.agent?{titre:'Jeu de voiture',genre:'page',contenu:'<html><body>'+'v'.repeat(60)+'</body></html>',resume:'Un jeu avec un score.'}:{actions:[],dire:'Ok.'})};
  const equipe=creerEquipe({reglages:()=>({prenom:'Camille',ia:true,web:true,equipe:true,budget:'normal',matin:false,facteur:false,messages:false,agenda:false,rangeur:false,gardien:false,chineur:false,...o.r}),agir,penser,dire:s=>dits.push(s),garder:s=>{carnet.s=s},memoire:()=>carnet.s,moi:()=>''});
  const base={partage,reglages:()=>({ia:o.ia!==false,appareils:[]}),montrer(){},memoire:()=>disque.s,garder:s=>{disque.s=s},agir,penser,equipe};
  return {mac:creerMoteur({...base}),tel:creerMoteur({...base,telephone:true}),equipe,faits,pense,dits,ateliers,reponses:()=>faits.filter(x=>x.k==='telephoneRepondre')};
}
test('Même mémoire sur le Mac et sur l’iPhone, dans les deux sens',async()=>{
  const w=monde();await w.mac.demande('mon robot s’appelle Pixel');await w.tel.demande('tu te souviens de mon robot ?');assert.match(w.pense.at(-1).demande,/Pixel/);assert.match(w.pense.at(-1).demande,/depuis son iPhone/);
  await w.tel.demande('je rentre à six heures');await w.mac.demande('je rentre quand');assert.match(w.pense.at(-1).demande,/six heures/);assert.doesNotMatch(w.pense.at(-1).demande,/depuis son iPhone/);assert.match(w.pense.at(-1).demande,/Pixel/)});
test('Écrire de loin ne coupe pas ce qu’il est en train de dire sur le Mac',async()=>{
  let lacher;const w=monde({penser:d=>undefined}),h=w;const lent=creerMoteur({reglages:()=>({prenom:'Camille',ia:true}),montrer(){},agir:async()=>'',penser:()=>new Promise(r=>{lacher=()=>r('{"actions":[],"dire":"Voilà."}')})});
  const p=lent.demande('une longue question');await pause();await h.tel.demande('salut');lacher();assert.equal((await p).dire,'Voilà.')});
test('Depuis l’iPhone : ce qui demande l’écran est refusé, « cherche » et « code » vont à l’équipe',async()=>{
  const w=monde();for(const q of ['clique sur Nouveau','écris bonjour tout le monde','aide-moi','capture d’écran','éteins le mac','montre-moi l’équipe']){const r=await w.tel.demande(q);assert.match(r.dire,/devant ton Mac/,q)}assert.equal(w.faits.length,0);
  assert.match((await w.tel.demande('cherche un tuto Blender')).dire,/Chercheur/);await pause();assert.match(w.pense.at(-1).demande,/Cherche un tuto Blender/i);
  const m=monde({penser:d=>d.agent?undefined:{actions:[{k:'faire',a:'x',b:''}],dire:''}});assert.match((await m.tel.demande('range mes fenêtres')).dire,/devant ton Mac/)});
test('Un travail demandé de loin : la réponse revient sur l’iPhone, avec une notif s’il n’est pas là',async()=>{
  const w=monde();w.equipe.tour(Date.now(),{absent:true});assert.match((await w.tel.demande('demande au codeur de faire un jeu de voiture')).dire,/Codeur/);await pause();
  assert.equal(w.reponses().length,1);assert.match(w.reponses()[0].a,/Codeur a terminé : Jeu de voiture/);assert.equal(w.faits.filter(x=>x.k==='telephone').length,1);
  const v=monde();v.equipe.tour(Date.now(),{});await v.mac.demande('demande au codeur de faire un jeu de voiture');await pause();assert.equal(v.reponses().length,0)});
test('« Continue le jeu de voiture » : il reprend le fichier existant, l’ancien reste',async()=>{
  const w=monde();w.equipe.tour(Date.now(),{});await w.mac.demande('demande au codeur de faire un jeu de voiture');await pause();const n=w.pense.length;
  const r=await w.tel.demande('demande au codeur de continuer le jeu de voiture et ajoute un score');assert.match(r.dire,/reprend « Jeu de voiture »/);await pause();
  const d=w.pense[n].demande;assert.match(d,/Version actuelle/);assert.match(d,/vvvvv/);assert.match(d,/ajoute un score/);assert.ok(w.faits.some(x=>x.k==='lireCreation'));assert.equal(w.faits.filter(x=>x.k==='creation').length,2);assert.ok(!w.faits.some(x=>/supprim|corbeille/.test(x.k)));
  const c=w.faits.filter(x=>x.k==='creation').at(-1).b;assert.equal(c.split('Content-Security-Policy').length,2);
  w.equipe.mission('fais un jeu de poisson');await pause();assert.doesNotMatch(w.pense.at(-1).demande,/Version actuelle/)});
test('Envoyer un message de loin : toujours son oui, et il a le temps de répondre',async()=>{
  const vrai=Date.now;let t=vrai();Date.now=()=>t;try{
    const w=monde({penser:()=>({actions:[{k:'message',a:'Léa',b:'J’arrive'}],dire:''})}),r=await w.tel.demande('dis à Léa que j’arrive');assert.equal(r.confirmer,true);assert.ok(!w.faits.some(x=>x.k==='envoyerMessage'));t+=8*60e3;await w.tel.demande('oui');assert.equal(w.faits.filter(x=>x.k==='envoyerMessage').length,1);
    const v=monde({penser:()=>({actions:[{k:'message',a:'Léa',b:'J’arrive'}],dire:''})});await v.tel.demande('dis à Léa que j’arrive');await v.mac.demande('oui');assert.ok(!v.faits.some(x=>x.k==='envoyerMessage'),'un oui dit au Mac ne valide pas la question posée sur l’iPhone')}finally{Date.now=vrai}});
/* Une longue liste avant de dormir : un seul ordre « impossible de loin » (Leboncoin) faisait tomber tous les autres. */
const SOIR='je vais dormir, mets les chineurs, le chercheur, range mes mails, range mes fichiers, dis-moi mon agenda et cherche un écran à 200 euros à Saint-Malo en Bretagne';
const chine=(o={})=>monde({r:{chineur:true,region:'Bretagne',prix:150,...o.r},agir:d=>{if(d.k==='leboncoinAdresse')return 'https://www.leboncoin.fr/recherche?text='+encodeURIComponent(d.a);if(d.k==='siteLire'){if(o.panne)throw Error(o.panne);return JSON.stringify({url:d.a,titre:'leboncoin',code:200,liens:[{t:'Écran Samsung 24 pouces 60 €',u:'https://www.leboncoin.fr/ad/x/1'}],texte:o.texte??'Écran Samsung 24 pouces\n60 €\nSaint-Malo\nÉcran LG\n90 €'})}if(d.k==='ranger'){if(o.rangerRate)throw Error('Le dossier ne répond pas.');return 'Tout est rangé.'}},
  penser:d=>d.agent==='chineur'?{affaires:o.affaires||[{n:0,titre:'Écran Samsung',prix:60,revente:110,lieu:'Saint-Malo',note:8,raison:'bon prix',suspect:false}]}:d.agent?undefined:{actions:o.actions,dire:o.dire||''}});
const LISTE=[{k:'chiner',a:'écran pc 200 euros Saint-Malo Bretagne',b:''},{k:'ranger',a:'Téléchargements',b:''},{k:'agenda',a:"aujourd'hui",b:''}];
test('De loin, une longue liste : tout part, même Leboncoin, et la réponse des Chineurs revient sur l’iPhone',async()=>{
  const w=chine({actions:[...LISTE,{k:'partir',a:'',b:''},{k:'web',a:'écran à 200 euros en Bretagne',b:''}],dire:'Bonne nuit !'});w.equipe.tour(Date.now(),{absent:true});
  const u=await w.tel.demande(SOIR);assert.equal(u.confirmer,true);assert.doesNotMatch(u.dire,/devant ton Mac/);assert.ok(!w.faits.some(x=>['ranger','leboncoinAdresse','siteLire'].includes(x.k)),'rien avant son oui');const r=await w.tel.demande('oui');assert.match(r.dire,/Chineurs vont voir sur Leboncoin : écran pc\. Je t’écris ici/);assert.match(r.dire,/Tout est rangé/);assert.match(r.dire,/tu n’as rien de prévu/);assert.match(r.dire,/Chercheur/,'« cherche » n’est pas oublié');assert.ok(!r.partir);
  await pause(20);assert.deepEqual(w.faits.find(x=>x.k==='leboncoinAdresse'),{k:'leboncoinAdresse',a:'écran pc',b:'200'},'l’objet seul, et son prix à lui');
  assert.ok(w.reponses().some(x=>/annonces de Leboncoin pour « écran pc »\. Écran Samsung à 60 euros, à Saint-Malo.*lien de la première : https:\/\/www\.leboncoin\.fr\/ad/.test(x.a)),JSON.stringify(w.reponses()));assert.ok(!w.dits.some(x=>/Leboncoin/.test(x)),'pas à voix haute dans une pièce vide');
});
test('De loin, un seul ordre impossible ne fait plus tomber les autres : il dit lequel attend',async()=>{
  const w=chine({actions:[{k:'bouton',a:'Nouveau',b:''},...LISTE,{k:'faire',a:'remplir le formulaire',b:''}]});w.equipe.tour(Date.now(),{});
  const u=await w.tel.demande(SOIR);assert.match(u.dire,/Le reste, je peux le faire seulement quand tu es devant ton Mac : cliquer sur « Nouveau », remplir le formulaire\. Je confirme \?$/);assert.match((await w.tel.demande('oui')).dire,/Tout est rangé/);
  const l=chine({actions:[{k:'agenda',a:"aujourd'hui",b:''},{k:'bouton',a:'Nouveau',b:''}]});assert.match((await l.tel.demande('mon agenda et clique sur nouveau')).dire,/rien de prévu\. Le reste, .*devant ton Mac : cliquer sur « Nouveau »\.$/i);assert.ok(!w.faits.some(x=>['bouton','cliquer','element'].includes(x.k)));
  const c=chine({actions:[{k:'verrouiller',a:'',b:''},{k:'bouton',a:'Nouveau',b:''}]}),q=await c.tel.demande('prépare ma nuit, puis clique sur le bouton nouveau pour moi');assert.equal(q.confirmer,true);assert.match(q.dire,/devant ton Mac : cliquer sur « Nouveau »\. Je confirme \?$/);assert.equal(c.faits.length,0);
  await c.tel.demande('oui');assert.deepEqual(c.faits.map(x=>x.k),['verrouiller'],'son oui ne lance que ce qui était possible');
  const p=chine({rangerRate:true,actions:[{k:'ranger',a:'Téléchargements',b:''},{k:'agenda',a:"aujourd'hui",b:''}]}),s=(await p.tel.demande('range et donne mon agenda'),await p.tel.demande('oui'));assert.match(s.dire,/dossier ne répond pas.*rien de prévu/,'un ordre raté n’arrête pas le suivant');assert.equal(s.erreur,true);
});
test('De loin, si Leboncoin ne s’ouvre pas : il dit pourquoi, ne contourne rien, et le Chercheur continue sur Internet',async()=>{
  for(const [o,dit] of [[{panne:'La page ne s’est pas ouverte.'},/ne s’est pas ouverte/],[{texte:'leboncoin\nFaites glisser vers la droite'},/Je ne contourne pas ça/],[{texte:'leboncoin\nNous utilisons des cookies\nAccepter & Fermer'},/cookies/],[{texte:'Aucun résultat'},/aucune annonce/]]){
    const w=chine({...o,actions:[LISTE[0]]});w.equipe.tour(Date.now(),{absent:true});await w.tel.demande('mets les chineurs');await pause(20);
    const x=w.reponses()[0].a;assert.match(x,dit);assert.match(x,/Chercheur/);assert.doesNotMatch(x,/laisse-la|redis-moi/,'rien qu’il ne puisse faire de loin');assert.ok(w.pense.some(d=>d.agent==='chercheur'&&/écran pc, à 200 euros au maximum, à vendre ou livrable ici : Bretagne/.test(d.demande)),x)}
  const w=chine({actions:[LISTE[0]]});w.equipe.tour(Date.now(),{absent:true});assert.match((await w.mac.demande('mets les chineurs')).dire,/tu peux continuer/,'Mac verrouillé : leur navigateur travaille quand même');
});
test('Leboncoin : l’objet sans la ville ni le prix, sinon la page est vide',()=>{const v=(a,b='')=>{const x=require('../Cerveau/cerveau.js').verifier({k:'chiner',a,b},true);return [x.a,x.b]};
  for(const [a,b,o,p] of [['écran pc saint-malo sainte-anne en bretagne','','écran pc',''],['un écran à moins de 200 €','','écran','200'],['écran','180','écran','180'],['figurine Saint-Seiya','','figurine Saint-Seiya',''],['iPhone 13','','iPhone 13',''],['vélo de 26 pouces','','vélo de 26 pouces',''],['carte de Bretagne','','carte de Bretagne',''],['','n’importe quoi','','']])assert.deepEqual(v(a,b),[o,p],a)});
test('Sur le Mac aussi, « je vais dormir » et « cherche » n’effacent pas le reste de la liste',async()=>{
  const w=chine({actions:[{k:'partir',a:'',b:''},{k:'web',a:'écran à 200 euros',b:''},{k:'ranger',a:'Téléchargements',b:''}]});w.equipe.tour(Date.now(),{});const u=await w.mac.demande(SOIR);assert.ok(!u.partir);const r=await w.mac.demande('oui');assert.match(r.dire,/Tout est rangé/);assert.match(r.dire,/Chercheur/);assert.ok(!r.partir);
  const n=chine({actions:[{k:'partir',a:'',b:''}],dire:'Bonne nuit !'}),s=await n.mac.demande('bon, à demain alors');assert.equal(s.partir,true,'seul, au revoir reste au revoir');
});
test('La conversation avec lui-même n’est pas prise pour un message de quelqu’un',()=>{const l=[{ligne:1,chat:'any;-;+33639980000',groupe:0,titre:'',de:'+33639980000',moi:0,date:1,texte:'résumé'}];assert.equal(M.unir({im:{l},telephone:'any;-;+33639980000'}).length,0);assert.equal(M.unir({im:{l},telephone:''}).length,1)});
test('Relier et débrancher',()=>{for(const s of ['connecte mon iPhone','relie mon téléphone','connecte-toi à mon iPhone','branche mon portable'])assert.equal(direct(s)?.k,'iphone',s);assert.equal(direct('déconnecte mon iPhone').k,'iphoneStop');
  const m=fs.readFileSync(path.join(__dirname,'../Sources/Messagerie.m'),'utf8');assert.match(m,/hasPrefix:\[SIGNE/);assert.match(m,/envoyes\.count>=60/);assert.match(m,/envoye&&\(recu\|\|\[moi containsObject/)});
