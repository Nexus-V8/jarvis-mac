/* Le regard : décide si l'utilisateur est bloqué, à partir du texte de sa fenêtre et du nombre de clics et de touches
   (jamais lesquelles). Pas d’IA ici, rien n’est gardé au-delà de quelques minutes, rien ne quitte le Mac. */
(function(root){
'use strict';
const plier=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
const ERREUR=/\b(?:erreur|error|echec|echoue|failed|failure|exception|traceback|introuvable|not found|impossible (?:de|d'|a)|unable to|cannot|could not|n'a pas pu|invalide?|refusee?|denied|undefined|crash|plante|non reconnu|deconnecte|disconnected|timed? ?out|delai depasse)\b/;
const BANAL=/\b(?:0 (?:erreur|error)|no errors?|aucune erreur|sans erreur|gestion des erreurs|error handling)\b/;
const CHERCHE=/\b(?:comment [a-z]+|pourquoi|ne (?:marche|fonctionne) pas|marche pas|how to|not working|doesn'?t work|fix|resoudre|probleme|tuto)\b/;
const MOTEUR=/\b(?:google|duckduckgo|bing|ecosia|qwant|recherche)\b/;
const NAVIGATEUR=/safari|chrome|firefox|edge|brave|arc|opera/;
// Fenêtres privées par nature : jamais lues, jamais proposées. L’application consulte cette liste avec le titre, avant de capturer la fenêtre.
const PRIVE=/\b(?:banque|bank|credit agricole|caisse d'epargne|boursorama|boursobank|paypal|revolut|impots|ameli|mot de passe|mots de passe|password|connexion|se connecter|sign in|log ?in|navigation privee|private browsing|incognito|inprivate|paiement|checkout|whatsapp|messenger|gmail|boite de reception|inbox)\b/;
const RYTHME={rare:2,normal:1,souvent:.55};
function creerRegard(o={}){
  const r={rythme:'normal',...o};let fen=new Map(),dernier=-1e12,refus=new Map(),propositions=[],recherches=[],passe=[];
  const cle=v=>plier(v.app)+'|'+plier(v.titre).slice(0,80);
  const commun=(a,b)=>{if(!a.length||!b.length)return 0;const s=new Set(b);return a.filter(x=>s.has(x)).length/Math.max(a.length,b.length)};
  return {
    regler(n){Object.assign(r,n)},
    prive:v=>PRIVE.test(plier(v.titre||'')),
    refuse(t){const d=propositions.at(-1);if(d)refus.set(d.app+'|'+d.type,t+45*60e3)},
    // v : {app, titre, texte:[…], gestes: clics et touches depuis la dernière fois}
    observer(v,t){
      if(!v||PRIVE.test(plier(v.titre||'')))return null;
      const k=RYTHME[r.rythme]||1,app=plier(v.app),nav=NAVIGATEUR.test(app),id=cle(v),lignes=(v.texte||[]).map(plier).filter(x=>x.length>2).slice(0,200);
      let f=fen.get(id);if(!f||t-f.vu>5*60e3)fen.set(id,f={debut:t,vu:t,base:new Set(lignes),erreurs:new Map(),gestes:0});
      f.vu=t;f.gestes+=v.gestes||0;for(const [i,x] of fen)if(t-x.vu>15*60e3)fen.delete(i);
      let trouve=null;
      // 1. Un message d’erreur apparaît pendant le travail et reste là.
      for(const l of lignes)if(l.length<180&&ERREUR.test(l)&&!BANAL.test(l)&&!f.base.has(l)){const e=f.erreurs.get(l)||{debut:t,fois:0,gestes:0};e.fois++;e.vu=t;e.gestes+=v.gestes||0;f.erreurs.set(l,e)}
      for(const [l,e] of f.erreurs){
        if(e.vu!==t){if(t-e.vu>10*60e3)f.erreurs.delete(l);continue}
        const reste=(nav?70e3:30e3)*k;
        if(t-e.debut>=reste&&e.fois>=3&&e.gestes>=(nav?6:2)){const brut=(v.texte||[]).find(x=>plier(x)===l)||l;trouve={type:'erreur',raison:'message affiché : '+brut.slice(0,200),sujet:'une erreur dans '+v.app}}
      }
      // 2. Plusieurs recherches de dépannage différentes en peu de temps.
      const ti=plier(v.titre||'');
      if(nav&&MOTEUR.test(ti)&&CHERCHE.test(ti)&&!recherches.some(x=>x.ti===ti))recherches.push({ti,t});
      recherches=recherches.filter(x=>t-x.t<8*60e3);
      if(!trouve&&recherches.length>=Math.ceil(3*k)){trouve={type:'recherche',raison:'recherches successives : '+recherches.map(x=>x.ti.slice(0,80)).join(' ; '),sujet:'ce que tu cherches'}}
      // 3. Beaucoup de gestes au même endroit, sans que la fenêtre avance.
      passe.push({id,t,lignes,gestes:v.gestes||0});passe=passe.filter(x=>t-x.t<9*60e3*k);
      const la=passe.filter(x=>x.id===id),duree=6*60e3*k,vieux=la.find(x=>t-x.t>=duree);
      if(!trouve&&!nav&&vieux&&lignes.length>=8&&la.filter(x=>x.t>vieux.t).reduce((s,x)=>s+x.gestes,0)>=70&&la.filter(x=>x.t>=vieux.t).every(x=>commun(x.lignes,lignes)>.9))trouve={type:'surplace',raison:'beaucoup de gestes dans '+v.app+' depuis plusieurs minutes sans que rien ne change',sujet:v.app};
      if(!trouve)return null;
      propositions=propositions.filter(x=>t-x.t<60*60e3);
      if(t-dernier<8*60e3*k||propositions.length>=(r.rythme==='souvent'?6:3)||(refus.get(app+'|'+trouve.type)||0)>t)return null;
      dernier=t;propositions.push({app,type:trouve.type,t});recherches=[];passe=[];f.erreurs.clear();for(const l of lignes)f.base.add(l);
      return trouve;
    }
  };
}
const api={creerRegard};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Regard=api;
})(globalThis);
