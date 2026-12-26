#include "Boites.h"
#include <errno.h>
#include <fcntl.h>
#include <sqlite3.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
/* Dates d’Apple : depuis le 1er janvier 2001, en nanosecondes chez Messages, en secondes chez WhatsApp. */
#define IM_DATE "(CASE WHEN m.date>1e12 THEN m.date/1e9 ELSE m.date END+978307200)*1000"
#define IM_TEXTE "coalesce(nullif(texte(m.text,m.attributedBody),''),CASE WHEN m.cache_has_attachments THEN '(une pièce jointe)' END,'')"
#define IM_LIEN " FROM message m JOIN chat_message_join j ON j.message_id=m.ROWID JOIN chat c ON c.ROWID=j.chat_id LEFT JOIN handle h ON h.ROWID=m.handle_id"
#define IM_VRAI " m.item_type=0 AND coalesce(m.associated_message_type,0)=0 "
#define IM_LIGNE "json_object('ligne',m.ROWID,'chat',c.guid,'groupe',CASE c.style WHEN 43 THEN 1 ELSE 0 END,'titre',coalesce(c.display_name,''),'de',coalesce(h.id,''),'moi',m.is_from_me,'date'," IM_DATE ",'texte'," IM_TEXTE ") o,m.date d"
#define WA_LIEN " FROM ZWAMESSAGE m JOIN ZWACHATSESSION s ON s.Z_PK=m.ZCHATSESSION LEFT JOIN ZWAGROUPMEMBER g ON g.Z_PK=m.ZGROUPMEMBER"
/* Jamais les discussions verrouillées, cachées ou archivées, ni les annonces du système. */
#define WA_VRAI " s.ZSESSIONTYPE IN (0,1) AND (coalesce(s.ZFLAGS,0)&131072)=0 AND coalesce(s.ZHIDDEN,0)=0 AND coalesce(s.ZREMOVED,0)=0 AND m.ZMESSAGETYPE NOT IN (6,10) "
#define WA_TEXTE "coalesce(nullif(texte(m.ZTEXT,NULL),''),CASE m.ZMESSAGETYPE WHEN 1 THEN '(une photo)' WHEN 2 THEN '(une vidéo)' WHEN 3 THEN '(un message vocal)' WHEN 4 THEN '(un contact)' WHEN 5 THEN '(une position)' WHEN 8 THEN '(un document)' WHEN 11 THEN '(un GIF)' WHEN 15 THEN '(un autocollant)' END,'')"
#define WA_LIGNE "json_object('ligne',m.Z_PK,'chat',s.ZCONTACTJID,'groupe',s.ZSESSIONTYPE,'titre',coalesce(s.ZPARTNERNAME,''),'de',coalesce(g.ZCONTACTNAME,''),'moi',m.ZISFROMME,'date',(m.ZMESSAGEDATE+978307200)*1000,'texte'," WA_TEXTE ") o,m.ZMESSAGEDATE d"
#define TOUT(x) "SELECT coalesce(json_group_array(json(o)),'[]') FROM (" x ")"
static const char *const QUESTIONS[][2]={
    {"im.nonlus",TOUT("SELECT " IM_LIGNE IM_LIEN " WHERE m.is_from_me=0 AND m.is_read=0 AND" IM_VRAI "AND m.date>(?2-978307200)*1e9 ORDER BY m.date DESC LIMIT 40")},
    {"im.fil",TOUT("SELECT " IM_LIGNE IM_LIEN " WHERE c.guid=?1 AND" IM_VRAI "ORDER BY m.date DESC LIMIT ?2")},
    {"im.chats",TOUT("SELECT json_object('chat',c.guid,'groupe',CASE c.style WHEN 43 THEN 1 ELSE 0 END,'titre',coalesce(c.display_name,''),'de',coalesce((SELECT group_concat(h.id,',') FROM chat_handle_join k JOIN handle h ON h.ROWID=k.handle_id WHERE k.chat_id=c.ROWID),''),'date',(max(j.message_date)/1e9+978307200)*1000) o FROM chat c JOIN chat_message_join j ON j.chat_id=c.ROWID GROUP BY c.ROWID ORDER BY max(j.message_date) DESC LIMIT 400")},
    {"im.dernier","SELECT json_object('ligne',coalesce(max(ROWID),0)) FROM message"},
    {"im.envoyes",TOUT("SELECT json_object('ligne',m.ROWID,'texte',texte(m.text,m.attributedBody),'erreur',m.error,'parti',m.is_sent) o FROM message m WHERE m.is_from_me=1 AND m.ROWID>?2 ORDER BY m.ROWID LIMIT 20")},
    /* Le téléphone de l’utilisateur : ses propres adresses, le code de jumelage, puis la conversation avec lui-même. */
    {"im.comptes","SELECT coalesce(json_group_array(DISTINCT account),'[]') FROM message WHERE is_from_me=1 AND account<>''"},
    {"im.appelants","SELECT coalesce(json_group_array(DISTINCT destination_caller_id),'[]') FROM message WHERE destination_caller_id<>''"},
    {"im.code",TOUT("SELECT json_object('ligne',m.ROWID,'chat',c.guid,'moi',m.is_from_me,'service',coalesce(m.service,'')) o" IM_LIEN " WHERE c.style=45 AND m.ROWID>?2 AND texte(m.text,m.attributedBody)=?1 ORDER BY m.ROWID LIMIT 20")},
    /* La copie reçue n’est acceptée que par iMessage : un SMS peut mentir sur son expéditeur. */
    {"im.telephone",TOUT("SELECT json_object('ligne',m.ROWID,'moi',m.is_from_me,'date'," IM_DATE ",'texte',texte(m.text,m.attributedBody)) o" IM_LIEN " WHERE c.guid=?1 AND c.style=45 AND m.ROWID>?2 AND (m.is_from_me=1 OR m.service='iMessage') AND" IM_VRAI "ORDER BY m.ROWID LIMIT 30")},
    {"wa.nonlus",TOUT("SELECT o,d FROM (SELECT " WA_LIGNE ",row_number() OVER (PARTITION BY s.Z_PK ORDER BY m.ZMESSAGEDATE DESC,m.Z_PK DESC) r,s.ZUNREADCOUNT n" WA_LIEN " WHERE m.ZISFROMME=0 AND s.ZUNREADCOUNT>0 AND coalesce(s.ZARCHIVED,0)=0 AND" WA_VRAI "AND m.ZMESSAGEDATE>?2-978307200) WHERE r<=n ORDER BY d DESC LIMIT 40")},
    {"wa.fil",TOUT("SELECT " WA_LIGNE WA_LIEN " WHERE s.ZCONTACTJID=?1 AND" WA_VRAI "ORDER BY m.ZMESSAGEDATE DESC,m.Z_PK DESC LIMIT ?2")},
    {"wa.chats",TOUT("SELECT json_object('chat',s.ZCONTACTJID,'groupe',s.ZSESSIONTYPE,'titre',coalesce(s.ZPARTNERNAME,''),'de','','date',(max(m.ZMESSAGEDATE)+978307200)*1000) o" WA_LIEN " WHERE" WA_VRAI "GROUP BY s.Z_PK ORDER BY max(m.ZMESSAGEDATE) DESC LIMIT 400")},
    {"wa.dernier","SELECT json_object('ligne',coalesce(max(Z_PK),0)) FROM ZWAMESSAGE"},
    {"wa.envoyes",TOUT("SELECT json_object('ligne',m.Z_PK,'texte',texte(m.ZTEXT,NULL),'erreur',0,'parti',1) o" WA_LIEN " WHERE m.ZISFROMME=1 AND s.ZCONTACTJID=?1 AND m.Z_PK>?2 ORDER BY m.Z_PK LIMIT 20")},
    {"wa.numero",TOUT("SELECT json_object('numero',ZWHATSAPPID) o FROM ZWAADDRESSBOOKCONTACT WHERE ZLID=?1 AND ZWHATSAPPID IS NOT NULL LIMIT 1")}};
/* Les messages récents d’Apple rangent leur texte dans un « typedstream » : le mot NSString, un « + », la longueur, puis le texte. */
static const unsigned char *corps(const unsigned char *b,int n,int *longueur){
    for(int i=0;i+10<n;i++){
        if(memcmp(b+i,"NSString",8))continue;
        for(int k=i+8;k<i+20&&k+1<n;k++){
            if(b[k]!='+')continue;
            long l=b[k+1];int p=k+2;
            if(l==0x81&&p+2<=n){l=b[p]|b[p+1]<<8;p+=2;}
            else if(l==0x82&&p+4<=n){l=(long)b[p]|(long)b[p+1]<<8|(long)b[p+2]<<16|(long)b[p+3]<<24;p+=4;}
            else if(l>=0x80)return NULL;
            if(l<0||l>n-p)return NULL;
            *longueur=(int)l;return b+p;
        }
    }
    return NULL;
}
/* texte(simple, corps) : le texte lisible, sans le caractère qui marque la place d’une image. */
static void texte(sqlite3_context *c,int k,sqlite3_value **v){
    (void)k;const unsigned char *s=sqlite3_value_text(v[0]);int n=s?sqlite3_value_bytes(v[0]):0;
    if(n==0&&sqlite3_value_type(v[1])==SQLITE_BLOB)s=corps(sqlite3_value_blob(v[1]),sqlite3_value_bytes(v[1]),&n);
    if(!s||n<=0){sqlite3_result_text(c,"",0,SQLITE_STATIC);return;}
    if(n>8000){n=8000;while(n>0&&(s[n]&0xC0)==0x80)n--;}
    char *r=sqlite3_malloc(n+1);int j=0;if(!r){sqlite3_result_error_nomem(c);return;}
    for(int i=0;i<n;i++){
        if(i+2<n&&s[i]==0xEF&&s[i+1]==0xBF&&s[i+2]==0xBC){i+=2;continue;}
        r[j++]=s[i]<32?' ':(char)s[i];
    }
    while(j>0&&r[j-1]==' ')j--;
    int d=0;while(d<j&&r[d]==' ')d++;
    sqlite3_result_text(c,r+d,j-d,SQLITE_TRANSIENT);sqlite3_free(r);
}
char *boite_lire(const char *fichier,const char *quoi,const char *t,double nombre,EtatBoite *etat){
    const char *sql=NULL;*etat=BOITE_INCONNUE;
    for(size_t i=0;i<sizeof QUESTIONS/sizeof *QUESTIONS;i++)if(!strcmp(QUESTIONS[i][0],quoi))sql=QUESTIONS[i][1];
    if(!sql||!fichier||strlen(fichier)>900)return NULL;
    int f=open(fichier,O_RDONLY);
    if(f<0){*etat=errno==ENOENT||errno==ENOTDIR?BOITE_ABSENTE:BOITE_ACCES;return NULL;}
    close(f);
    sqlite3 *b=NULL;sqlite3_stmt *q=NULL;char *r=NULL;
    for(int essai=0;essai<2&&!r;essai++){
        int ok;
        if(!essai)ok=sqlite3_open_v2(fichier,&b,SQLITE_OPEN_READONLY,NULL);
        else{   /* l’application est fermée : son fichier ne bouge pas, on peut le lire tel quel */
            char u[2800]="file:";size_t p=5;
            for(const char *c=fichier;*c;c++)p+=(size_t)snprintf(u+p,sizeof u-p,strchr("?#%",*c)||*c==' '?"%%%02X":"%c",(unsigned char)*c);
            snprintf(u+p,sizeof u-p,"?immutable=1");ok=sqlite3_open_v2(u,&b,SQLITE_OPEN_READONLY|SQLITE_OPEN_URI,NULL);
        }
        if(ok==SQLITE_OK){
            sqlite3_busy_timeout(b,2000);
            sqlite3_create_function(b,"texte",2,SQLITE_UTF8|SQLITE_DETERMINISTIC,NULL,texte,NULL,NULL);
            if(sqlite3_prepare_v2(b,sql,-1,&q,NULL)==SQLITE_OK){
                if(sqlite3_bind_parameter_count(q)>=1)sqlite3_bind_text(q,1,t?t:"",-1,SQLITE_TRANSIENT);
                if(sqlite3_bind_parameter_count(q)>=2)sqlite3_bind_double(q,2,nombre);
                if(sqlite3_step(q)==SQLITE_ROW){const char *s=(const char *)sqlite3_column_text(q,0);if(s)r=strdup(s);}
            }
        }
        int code=b?sqlite3_errcode(b):SQLITE_CANTOPEN;
        sqlite3_finalize(q);q=NULL;sqlite3_close(b);b=NULL;
        if(!r&&code==SQLITE_AUTH){*etat=BOITE_ACCES;return NULL;}
        if(!r&&code!=SQLITE_CANTOPEN&&code!=SQLITE_READONLY)break;
    }
    if(r)*etat=BOITE_OK;
    return r;
}
