/* Aperçu des réglages en un seul fichier, à ouvrir dans un navigateur. L’application n’en a pas besoin. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const lire=f=>fs.readFileSync(path.join(__dirname,'..','Interface',f),'utf8');
/* Les réglages de chaque équipe : les vrais textes du cerveau, pour que l'aperçu ne mente pas. */
/* Un autre bureau que « Création » : node Outils/assembler.cjs maths apercu-maths.html */
const [modele='creation',sortie=path.join(__dirname,'..','Apercu-Reglages.html')]=process.argv.slice(2);if(modele!=='creation')globalThis.BUREAU=JSON.stringify({modele});
const BU=require('../Cerveau/bureaux.js'),O=require('../Cerveau/outils.js'),K=require('../Cerveau/chef.js'),J=require('../Cerveau/ajouts.js');
/* Un skill et un connecteur d'exemple, rangés par le vrai code. */
let ajouts=J.changer(J.lire(),{skill:{nom:'Films de voiture',dit:'Quand je demande une voiture ou une course',guide:'La voiture entre toujours par la gauche. Un plan dure deux secondes au plus.',groupes:[modele==='creation'?'videastes':'createurs']}},'exemple1').etat;
ajouts=J.poser(ajouts,{id:'exemple2',nom:'Context7',url:'https://mcp.context7.com/mcp',groupes:['codeurs']},{outils:[{name:'resolve-library-id',description:'Trouve le bon mode d’emploi.',annotations:{readOnlyHint:true}},{name:'query-docs',description:'Lit une partie du mode d’emploi.',annotations:{readOnlyHint:true}}]}).etat;
ajouts=J.changer(ajouts,{site:{cat:'google',groupe:'chercheurs',oui:true}},'exemple3').etat;ajouts=J.changer(ajouts,{site:{cat:'wikipedia',groupe:'chercheurs',oui:true}},'exemple4').etat;
const bureauVu=BU.lire({modele}),leBureau={rangees:BU.rangees,vides:BU.vides(),bureau:{...BU.decrire(bureauVu),attend:false,neufs:BU.composer(bureauVu).map(g=>({id:g.id,nom:g.nom,role:g.role,perso:!!g.perso,socle:BU.SOCLE.includes(g.id),grandir:BU.peutGrandir(g),membres:g.membres.map(x=>({cle:x.cle,nom:x.nom,role:x.role}))}))},
 groupes:K.GROUPES.map(g=>({id:g.id,agent:g.agent,nom:g.nom,role:g.role,place:g.place,h:g.h,exemples:g.exemples||[],membres:g.membres.map(x=>({cle:x.cle,nom:x.nom,role:x.role}))}))};
const regl='globalThis.BUREAU_EXEMPLE='+JSON.stringify(leBureau).replace(/</g,'\\u003c')+';'+'globalThis.AJOUTS_EXEMPLE='+JSON.stringify(J.decrire(ajouts)).replace(/</g,'\\u003c')+';'+'globalThis.REGLAGES_EXEMPLE='+JSON.stringify(Object.fromEntries(K.GROUPES.map(g=>[g.id,O.decrire({},g.id)]))).replace(/</g,'\\u003c');
const css=lire('style.css'),js=lire('reglages.js'),bureau=lire('bureau.js'),h=t=>"'sha256-"+crypto.createHash('sha256').update(t).digest('base64')+"'";
fs.writeFileSync(sortie,lire('index.html')
 .replace("script-src 'self'; style-src 'self';","script-src "+h(bureau)+" "+h(regl)+" "+h(js)+"; style-src "+h(css)+";")
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>').replace('<script defer src="bureau.js"></script>\n<script defer src="reglages.js"></script>','')
 .replace('</body>',()=>'<script>'+bureau+'</script>\n<script>'+regl+'</script>\n<script>'+js+'</script>\n</body>'));
