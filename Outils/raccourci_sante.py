"""python3 Outils/raccourci_sante.py  →  Sante/raccourci.plist
Le raccourci « Ma santé » pour l’iPhone : il lit l’app Santé et écrit un petit texte dans iCloud Drive. Il n’écrit rien dans Santé.
La forme des actions vient de raccourcis réels publiés par MacStories (viticci/shortcuts-playground-plugin, licence MIT)."""
import plistlib,uuid,os
ici=os.path.dirname(os.path.abspath(__file__));A=[];morceaux=[]
uid=lambda n:str(uuid.uuid5(uuid.NAMESPACE_URL,'jarvis-sante/'+n)).upper()
def action(i,p):A.append({'WFWorkflowActionIdentifier':'is.workflow.actions.'+i,'WFWorkflowActionParameters':p})
def sortie(n,u):return {'OutputName':n,'OutputUUID':u,'Type':'ActionOutput'}
def jeton(n,u):return {'Value':sortie(n,u),'WFSerializationType':'WFTextTokenAttachment'}
def texte(l):
    s='';r={}
    for x in l:
        if isinstance(x,str):s+=x
        else:r['{%d, 1}'%len(s)]=x;s+='\ufffc'
    return {'Value':{'attachmentsByRange':r,'string':s},'WFSerializationType':'WFTextTokenString'}
def echantillons(cle,genre,jours,details):
    u=uid(cle);quand={'Bounded':True,'Operator':1001 if jours else 1002,'Property':'Start Date','Removable':False,'Values':{'Number':str(jours or 7),'Unit':16}}
    quoi={'Bounded':True,'Operator':4,'Property':'Type','Removable':False,'Values':{'Enumeration':{'Value':genre,'WFSerializationType':'WFStringSubstitutableState'}}}
    action('filter.health.quantity',{'UUID':u,'WFContentItemFilter':{'Value':{'WFActionParameterFilterPrefix':1,'WFContentPredicateBoundedDate':False,'WFActionParameterFilterTemplates':[quoi,quand]},'WFSerializationType':'WFContentPredicateTableTemplate'}})
    morceaux.append('\n@'+cle)
    for d in details:
        v=uid(cle+d);action('properties.health.quantity',{'UUID':v,'WFContentItemPropertyName':d,'WFInput':jeton('Health Samples',u)})
        morceaux.extend(['\n@'+d.split()[0].lower()+'\n',sortie(d,v)])
action('comment',{'WFCommentActionText':'Ce raccourci lit ton sommeil, ton cœur et tes pas dans Santé, et écrit un fichier texte dans ton iCloud Drive. Ton Mac le lit, et rien ne part ailleurs.'})
echantillons('sommeil','Sleep',8,['Value','Start Date','End Date'])
echantillons('coeur','Heart Rate',1,['Value','Start Date'])
echantillons('repos','Resting Heart Rate',8,['Value','Start Date'])
echantillons('pas','Steps',0,['Value','Source'])
T=uid('texte');action('gettext',{'UUID':T,'WFTextActionText':texte(['JARVIS SANTE 1\n',{'Type':'CurrentDate'}]+morceaux+['\n@fin'])})
N=uid('nom');action('setitemname',{'UUID':N,'WFInput':jeton('Text',T),'WFName':'jarvis-sante.txt'})
action('documentpicker.save',{'UUID':uid('fichier'),'WFInput':jeton('Renamed Item',N),'WFAskWhereToSave':False,'WFFileDestinationPath':'','WFSaveFileOverwrite':True})
w={'WFWorkflowActions':A,'WFWorkflowClientVersion':'900','WFWorkflowHasOutputFallback':False,'WFWorkflowIcon':{'WFWorkflowIconGlyphNumber':59717,'WFWorkflowIconStartColor':4282601983},'WFWorkflowImportQuestions':[],
   'WFWorkflowInputContentItemClasses':[],'WFWorkflowMinimumClientVersion':900,'WFWorkflowMinimumClientVersionString':'900','WFWorkflowName':'Ma santé','WFWorkflowOutputContentItemClasses':[],'WFWorkflowTypes':[]}
with open(ici+'/../Sante/raccourci.plist','wb') as f:plistlib.dump(w,f)
print(len(A),'actions')
