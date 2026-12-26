const test=require('node:test'),assert=require('node:assert/strict');
const {creerRegard}=require('../Cerveau/regard.js');
const S=1000,TXT=['Fichier','Édition','Connecter','Téléverser','Mes blocs','Mouvement','Capteurs','Contrôle','Variables'];
/* rejoue une scène : f(t) donne la fenêtre, toutes les 8 s ; renvoie les propositions */
function scene(min,f,o){const r=creerRegard(o),l=[];for(let t=0;t<=min*60*S;t+=8*S){const p=r.observer(f(t),t);if(p)l.push({...p,t})}return {l,r}}
const v=(texte,gestes=2,app='mBlock',titre='Projet')=>({app,titre,texte,gestes});
test('Travail normal pendant une heure : silence',()=>{const {l}=scene(60,t=>v([...TXT.slice(0,5),...Array.from({length:12},(_,i)=>'bloc '+Math.floor(t/40000+i))],6));assert.equal(l.length,0)});
test('Une erreur qui reste : proposition après trente secondes environ',()=>{const {l}=scene(4,t=>v(t>60*S?[...TXT,'Échec du téléversement : appareil introuvable']:TXT));assert.equal(l.length,1);assert.equal(l[0].type,'erreur');assert.ok(l[0].t>=90*S&&l[0].t<=105*S);assert.match(l[0].raison,/appareil introuvable/)});
test('Une erreur corrigée vite : silence',()=>{assert.equal(scene(10,t=>v(t>60*S&&t<80*S?[...TXT,'Erreur de connexion']:TXT)).l.length,0)});
test('Une erreur déjà là en arrivant, ou personne devant : silence',()=>{assert.equal(scene(5,()=>v([...TXT,'Erreur 404'])).l.length,0);assert.equal(scene(10,t=>v(t>60*S?[...TXT,'Erreur grave']:TXT,0)).l.length,0)});
test('Un article qui parle d’erreurs : silence',()=>{assert.equal(scene(20,t=>v(['La gestion des erreurs en Python','Aucune erreur trouvée','Paragraphe '+Math.floor(t/20000)],2,'Safari','Cours')).l.length,0)});
test('Recherches de dépannage à la suite',()=>{const q=['mbot2 ne marche pas - Google','comment connecter mbot2 - Google','mblock probleme port usb - Google'];const {l}=scene(5,t=>v(['résultat '+t],3,'Safari',q[Math.min(2,Math.floor(t/60000))]));assert.equal(l.length,1);assert.equal(l[0].type,'recherche')});
test('Beaucoup de clics sans que rien ne bouge',()=>{const {l}=scene(8,()=>v(TXT,4));assert.equal(l.length,1);assert.equal(l[0].type,'surplace')});
test('Un film ou un jeu presque sans texte : silence',()=>{assert.equal(scene(30,()=>v(['1:02'],9,'Jeu','Partie')).l.length,0)});
test('Fenêtres privées jamais observées',()=>{for(const t of ['Connexion - Ma banque','PayPal','Boîte de réception','Navigation privée','Mot de passe oublié','Gmail']){assert.ok(creerRegard().prive({titre:t}),t);assert.equal(scene(5,x=>v(x>60*S?['Erreur fatale ici']:[''],5,'Safari',t)).l.length,0)}});
test('Il n’insiste pas : espacé, limité, et muet après un refus',()=>{
  const f=t=>v([...TXT,...(t%(120*S)>40*S?['Erreur numero '+Math.floor(t/(120*S))]:[])],5),l=scene(60,f).l;assert.ok(l.length>=2&&l.length<=3,String(l.length));for(let i=1;i<l.length;i++)assert.ok(l[i].t-l[i-1].t>=8*60*S);
  const r=creerRegard();let n=0;for(let t=0;t<40*60*S;t+=8*S)if(r.observer(f(t),t)){n++;r.refuse(t)}assert.equal(n,1);
});
