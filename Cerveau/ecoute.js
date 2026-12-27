/* Tour de parole. Reçoit ce que la reconnaissance vocale entend, décide quand JARVIS est appelé
   et quand la phrase est finie. Aucun accès au micro ni au Mac ici : uniquement des décisions, donc testable. */
(function(root){
'use strict';
const plier=s=>Array.from(String(s).replace(/[’`]/g,"'"),c=>c.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()||c).join('');
const REVEIL=['jarvis','jarvi','jarvice','jarvisse','djarvis','jarviss','charvis','javis'];
const STOP=/^(?:annule|stop|laisse tomber|rien|non rien|c'est bon|tais-toi|arrete)$/;

/* « C’est bon, tu peux partir » : il s’en va tout de suite, sans répondre et sans passer par le cerveau. */
const PARTIR=new RegExp("^(?:(?:non|ok|okay|allez|bon|oui|merci|c'est bon|ca va|jarvis|beaucoup|maintenant|la|j'ai (?:fini|plus besoin de toi)|c'est tout|ce sera tout|rien d'autre) )*"
  +"(?:tu peux (?:partir|y aller|t'en aller|disposer|te taire|arreter|fermer|te coucher|dormir)|je veux que tu partes|pars|va-t'en|va t'en|vas-t'en|vas t'en|degage|casse-toi|tire-toi|laisse-moi(?: tranquille)?|ferme-la|au revoir|bonne nuit|a plus(?: tard)?|a bientot|c'est tout|ce sera tout|rien d'autre|j'ai (?:fini|plus besoin de toi)|merci|c'est bon)"
  +"(?: (?:merci|jarvis|maintenant|c'est bon|s'il te plait|stp|au revoir|a plus|a plus tard|beaucoup|pour l'instant))*$");
// Quels que soient les mots placés avant (« euh du coup Jarvis tu peux partir là ») : la fin de la phrase suffit.
const CONGE=/(?:^| )(?:tu peux (?:re)?(?:partir?|parties?|partis|y aller|t'en aller|disposer|te taire|te retirer|sortir|degager|disparaitre|raccrocher|dormir|t'arreter)|je veux que tu (?:partes|t'en ailles)|va-?t'en|va t'en|casse-toi|degage|au revoir)(?: (?:merci|jarvis|maintenant|la|c'est bon|s'il te plait|stp|a plus|tard|beaucoup|pour l'instant|hein|du coup|allez|ok|tout de suite|quoi))*$/;
const PAS=/\b(?:ne|n'|pas|quand|si|comment|pourquoi|avant|apres|dis|dit|ecris|traduis|cherche)\b/;
const lisse=s=>plier(s).replace(/[.,;:!?…]+/g,' ').replace(/\s+/g,' ').trim();
const conge=s=>{const f=lisse(s),m=CONGE.exec(f);return !!m&&f.split(' ').length<=14&&!PAS.test(f.slice(0,m.index))};
const depart=s=>PARTIR.test(lisse(s))||conge(s);

/* A-t-il fini sa phrase ? On regarde les derniers mots : « et je voudrais que… » n’est pas fini, « il fait quel temps » oui. */
const OUBLI=/(?:^| )(?:attends?|attendez|une seconde|deux secondes|laisse-moi (?:reflechir|finir|parler)|je reflechis|j'ai oublie|(?:c'etait|c'est|que) quoi deja|comment dire|comment (?:on|ca) (?:dit|s'appelle)(?: deja)?|je cherche(?: mes mots)?|je sais plus)$/;
const SUSPENDU=new RegExp("(?:^| )(?:de|du|des|d'|le|les|l'|un|une|et|mais|donc|que|qu'|qui|dont|pour|par|avec|sans|sur|sous|dans|en|a|au|aux|chez|vers|entre|comme|si|quand|parce|car|puis|ensuite|mon|ma|mes|ton|ta|tes|son|sa|ses|ce|cet|cette|ces|je|j'|tu|on|c'est|c'etait|est|ai|veux|voudrais|peux|faut|faudrait|sauf|genre|euh|heu|hum|bah|ben|enfin|bref|du coup|en fait|en mode|tu vois|ou|la|que quoi|de quoi)$");
const COMPLET=/(?:(?:es|est|sont|etes|vas?|c'est) ou|(?:es|est|suis|sont) la|c'est (?:qui|quand|pour qui|comme ca)|tu veux|(?:si|quand) tu (?:veux|peux)|ca (?:va|marche|y est)|je (?:sais|veux)(?: bien)?|comme ca)$/;
const NU=/^(?:ouvre|ferme|mets|lance|cherche|installe|change|va|fais|dis|ecris|envoie|joue|montre|code|cree|est-ce que|il faut|je veux|tu peux|peux-tu)(?:[- ]moi)?$/;
function attendre(s,patience=1800){
  const f=plier(s).replace(/[.,;:!?…]+/g,' ').replace(/\s+/g,' ').trim(),e=patience/1800;
  if(!f)return patience;
  if(OUBLI.test(f))return 12000*Math.max(1,e);
  if(NU.test(f))return 5000*e;
  if(COMPLET.test(f))return patience*.8;
  if(SUSPENDU.test(f)||/[,…]$/.test(String(s).trim()))return 5000*e;
  // Une longue explication contient des pauses plus longues qu’une petite question.
  return f.split(' ').length>25?patience*1.5:patience;
}

/* L'utilisateur parle pendant que JARVIS parle. L’annuleur d’écho a déjà retiré la voix de JARVIS du micro, mais il en reste
   parfois des miettes : tout morceau de phrase que JARVIS est justement en train de dire est écarté ici. */
const mots=s=>Array.from(String(s).matchAll(/[\p{L}\d]+(?:['’-][\p{L}\d]+)*/gu),m=>({m:plier(m[0]),i:m.index,f:m.index+m[0].length}));
function proches(a,b){
  if(a===b)return true;
  if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>2)return false;
  if(a.startsWith(b)||b.startsWith(a))return true;
  let i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++e>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}
  return e+(a.length-i)+(b.length-j)<=1;
}
function intrus(s,dit){
  const l=mots(s),d=mots(dit).map(x=>x.m),ou=l.map(x=>{const p=[];d.forEach((y,i)=>{if(proches(x.m,y))p.push(i)});return p});
  // Trois mots de suite dans le même ordre que la réponse (deux au tout début) : c’est l’écho.
  const echo=l.map(()=>false);
  for(let i=0;i<l.length;i++)for(const p of ou[i]){
    let n=1,q=p;while(i+n<l.length){const x=ou[i+n].find(y=>y>q&&y-q<=2);if(x===undefined)break;q=x;n++}
    if(n>=3||(n>=2&&(i===0||echo[i-1])))for(let k=0;k<n;k++)echo[i+k]=true;
  }
  const a=l.findIndex((x,i)=>!echo[i]);if(a<0)return {texte:'',rang:l.length,neufs:0,total:0};
  let b=l.length;while(b>a&&echo[b-1])b--;
  const lui=l.slice(a,b).filter((x,i)=>!echo[a+i]);
  return {texte:String(s).slice(l[a].i,l[b-1].f).trim(),rang:a,neufs:lui.filter((x,i)=>!d.some(y=>proches(x.m,y))).length,total:lui.length};
}
const COUPE=/^(?:(?:non|ok|okay|euh|oh|bon|hey|he|mais|allez|oui) )*(?:stop|stoppe|attends?|arrete|tais-toi|tais toi|chut|silence|la ferme|ferme-la|ca suffit|c'est bon|laisse tomber|annule|non|pas ca|pause)(?: |$)/;
const TAIRE=/^(?:(?:non|ok|okay|bon|allez|c'est bon|merci|jarvis) )*(?:stop|stoppe|arrete(?:-toi| toi| de parler)?|tais-toi|tais toi|chut|silence|la ferme|ferme-la|ca suffit|c'est bon|laisse tomber|annule|pause|merci|ok|okay)(?: (?:stop|merci|c'est bon|jarvis|chut))*$/;

function creerEcoute(options={}){
  const o={couper:'parler',patience:1800,attente:10000,maximum:60000,variantes:'',pret:null,oral:false,...options};
  /* Pendant un oral blanc : le temps de réfléchir avant de répondre, des silences plus longs, et une réponse de quatre minutes. */
  const temps=()=>o.oral?{patience:Math.max(o.patience,3500),attente:45000,maximum:240000}:o;
  let etat='veille',debut=0,change=0,texte='',acquis='',reveil=false,brut='',insiste=false,scelle=false,envoyee='',agi=false,coupure=false,rang=0,dernier=null;
  const motif=()=>{
    const mots=[...REVEIL,...String(o.variantes||'').split(',').map(x=>plier(x).trim()).filter(x=>x.length>=3)]
      .map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).sort((a,b)=>b.length-a.length);
    return new RegExp("(?:^|[^\\p{L}\\d])(?:"+mots.join('|')+")(?![\\p{L}\\d])",'gu');
  };
  let re=motif();
  // Texte dit après le dernier « Jarvis », ou null si JARVIS n’a pas été appelé.
  function apres(s){
    const n=String(s).normalize('NFC'),f=plier(n);let fin=-1;
    re.lastIndex=0;for(let m;(m=re.exec(f));)fin=m.index+m[0].length;
    return fin<0?null:n.slice(fin).replace(/^[\s,.;:!?…-]+/u,'').trim();
  }
  function ouvrir(t,avecReveil){etat='commande';debut=change=t;texte=acquis='';brut='';reveil=avecReveil;insiste=false;coupure=false;rang=0;dernier=null}
  function repos(){etat='veille';texte=acquis=brut=''}
  const entier=()=>(acquis+' '+texte).trim();
  function envoyer(){
    let s=entier();
    if(depart(s)||conge(texte)){repos();return [{type:'couper'}]}
    if(coupure){
      if(TAIRE.test(lisse(s))){repos();return [{type:'repos'}]}
      s=s.replace(/^(?:(?:stop|attends?|chut|tais-toi)[\s,.!…]+)+(?=\S)/i,'');   // « attends, ouvre plutôt Blender » : seule la suite compte
    }
    if(STOP.test(plier(s).replace(/[.!?]$/,'').trim())){repos();return [{type:'repos'}]}
    const i=insiste;etat='reflexion';envoyee=s;scelle=i;agi=false;insiste=false;texte=acquis='';return [i?{type:'demande',texte:s,insiste:true}:{type:'demande',texte:s}];
  }
  const decaler=s=>{if(!rang)return s;const l=mots(s);return l.length>rang?String(s).slice(l[rang].i).trim():l.length?String(s).slice(l[l.length-1].i).trim():''};
  // Il a commencé juste avant la fin de ma phrase : son début est gardé, l’écoute continue sans repartir de zéro.
  function enchaine(t){
    const d=dernier;if(!d||t-d.t>1600||!d.voix||!d.x.neufs)return null;
    ouvrir(t,false);coupure=true;rang=d.x.rang;texte=d.x.texte;brut=d.s;return [{type:'suiteParole'},{type:'texte',texte}];
  }
  return {
    get etat(){return etat},
    /* Pendant que JARVIS parle. dit : ce qu’il est en train de dire. voix : quelqu’un parle dans la pièce, assez fort.
       travail : JARVIS agit sans parler ; un film peut démarrer, alors seuls « stop » et son nom comptent.
       aveugle : pas d’annuleur d’écho avec cette voix, il faut être plus sûr. recolle : rien n’a encore été répondu. */
    pendant(s,final,t,{dit='',voix=false,aveugle=false,recolle=false,travail=false}={}){
      if(etat==='commande')return this.entendre(s,final,t);
      if(o.couper==='non'||!String(s).trim())return [];
      const x=intrus(s,dit),f=lisse(x.texte),nom=plier(dit).includes('jarvis')?null:apres(s);
      dernier={x,s,t,voix:voix||aveugle};
      const net=x.neufs>=(etat==='accueil'?2:3)+(aveugle?1:0)&&x.neufs/x.total>=(aveugle?.75:.6);
      const signal=COUPE.exec(f),neuf=signal&&mots(signal[0]).some(y=>!mots(dit).some(z=>proches(y.m,z.m)));
      if(nom===null&&!((neuf||(o.couper==='parler'&&net&&!travail))&&(voix||aveugle)))return x.neufs&&voix&&!travail?[{type:'baisse'}]:[];
      const avant=etat,debutPhrase=avant==='reflexion'&&!agi&&recolle&&!signal?envoyee:'';
      ouvrir(t,nom!==null);coupure=true;brut=s;acquis=debutPhrase;rang=nom!==null?0:x.rang;texte=nom!==null?nom:x.texte;
      return [{type:'coupe',avant},{type:'texte',texte:entier()}];
    },
    regler(n){Object.assign(o,n);re=motif()},
    // Raccourci clavier, menu ou claquement de mains : même effet que « Jarvis ».
    appeler(t){
      if(etat==='parle'||etat==='reflexion'){repos();return [{type:'couper'}]}
      if(etat==='commande'||etat==='accueil'){repos();return [{type:'repos'}]}
      etat='accueil';return [{type:'accueil'}];
    },
    // JARVIS prend la parole le premier. Refusé si l'utilisateur est déjà en train de lui parler.
    proposer(){if(etat!=='veille')return false;etat='accueil';return true},
    entendre(s,final,t){
      if(etat==='veille'){
        const suite=apres(s);if(suite===null)return [];
        ouvrir(t,true);texte=suite;brut=s;return [{type:'reveil'},{type:'texte',texte:suite}];
      }
      // Il reprend la parole alors que je réfléchis encore : il n’avait pas fini, on recolle les morceaux.
      if(etat==='reflexion'&&!scelle&&envoyee){
        const n=String(s).trim();if(plier(n).replace(/[^\p{L}\d]/gu,'').length<4)return [];
        const d=debut;ouvrir(t,false);debut=d;acquis=envoyee;texte=n;brut=s;envoyee='';return [{type:'reprise'},{type:'texte',texte:entier()}];
      }
      if(etat!=='commande')return [];
      if(s===brut&&!final)return [];
      let n=String(s).trim();
      if(reveil){const a=apres(n);if(a!==null)n=a}else if(rang)n=decaler(n);
      // Après un silence, macOS peut repartir d’une transcription vide : on garde le début.
      if(texte&&n&&n.length<texte.length*.6&&!plier(texte).startsWith(plier(n).slice(0,6)))acquis=entier();
      if(n&&n!==texte){texte=n;change=t}
      brut=s;
      // macOS clôt parfois la transcription tout seul, au milieu d’une phrase : ce n’est pas à lui de décider.
      if(final){acquis=entier();texte=brut='';rang=0}
      return [{type:'texte',texte:entier()}];
    },
    // voix : dernier instant où le micro a entendu une voix, même un « euh » que macOS n’écrit pas.
    tic(t,voix=0){
      if(etat!=='commande')return [];
      const s=entier(),{patience,attente,maximum}=temps();
      if(!s&&reveil&&t-debut>800){etat='accueil';return [{type:'accueil'}]}
      if(!s&&t-debut>attente){repos();return [{type:'repos'}]}
      if(!s)return [];
      const pause=insiste&&!texte?7000:depart(s)||conge(texte)?700:!o.oral&&o.pret&&o.pret(s)&&!NU.test(plier(s))?Math.min(900,patience):attendre(s,patience);
      const depuis=Math.max(change,Math.min(voix||0,change+4000));
      if(t-depuis>pause||t-debut>maximum)return envoyer();
      return [];
    },
    // Fin du « Je t’écoute » : la phrase qui suit est la demande.
    accueilli(t){if(etat!=='accueil')return [];const e=enchaine(t);if(e)return e;ouvrir(t,false);return [{type:'nouvelle'}]},
    // Une action a commencé ou JARVIS parle : la demande ne peut plus être complétée, seulement suivie d’une autre.
    sceller(action=true){scelle=true;if(action)agi=true;return []},
    // Le cerveau trouve la phrase coupée : on se tait et on attend la suite, une seule fois.
    continuer(t){if(etat!=='reflexion')return [];const s=envoyee;ouvrir(t,false);acquis=s;insiste=true;return [{type:'nouvelle'},{type:'texte',texte:s}]},
    repondre(){if(etat==='reflexion')etat='parle';return []},
    parole(t,suite,question=false){
      if(etat!=='parle')return [];
      // Après « Je confirme ? », seul un oui dit une fois la question finie compte.
      const e=suite&&!question?enchaine(t):null;if(e)return e;
      if(suite){ouvrir(t,false);return [{type:'nouvelle'},{type:'texte',texte:''}]}
      repos();return [{type:'repos'}];
    },
    bouton(texteBouton){if(etat!=='commande')return [];texte=texteBouton;acquis='';return envoyer()},
    arreter(){repos();return [{type:'repos'}]}
  };
}
const api={creerEcoute,plier,depart,attendre,intrus};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Ecoute=api;
})(globalThis);
