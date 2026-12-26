#include "Echo.h"
#include "speex/speex_echo.h"
#include "speex/speex_preprocess.h"
#include "speex/speex_resampler.h"
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
enum { T=256, QUEUE=4096, ANNEAU=1<<17, FILE_MAX=1<<15, AVANCE=480, SAUT=640, ATTENTE=5600, BLOC=8192, RETENUE=20, SOUFFLE=40 };
typedef struct { SpeexResamplerState *r; double f; } Voie;
struct Echo {
    pthread_mutex_t verrou;
    SpeexEchoState *annuleur; SpeexPreprocessState *finition;
    Voie haut,micro;
    int16_t anneau[ANNEAU]; int64_t refFin; bool refVue;      /* ce qui a été joué, rangé par instant */
    float file[FILE_MAX]; size_t enFile; int64_t debut; bool micVu;   /* micro en attente de sa référence */
    float eMicro,eReste,eRef,fond; unsigned histoire;   /* fond : un ventilateur, la rue */
    /* Tant que JARVIS parle seul, les restes d’écho sont rendus muets. Une trame est retenue 0,3 s : quand une voix
       est reconnue, le début du mot sort avec elle. */
    float retenue[RETENUE][T]; bool avecEcho[RETENUE]; int retenues; int ouvert,calme;
    float tampon[BLOC];
};
Echo *echo_ouvrir(void){
    Echo *e=calloc(1,sizeof *e);if(!e)return NULL;
    int f=ECHO_FREQUENCE,non=0,db=-45,dba=-18;
    pthread_mutex_init(&e->verrou,NULL);
    e->fond=1;
    e->annuleur=speex_echo_state_init(T,QUEUE);e->finition=speex_preprocess_state_init(T,f);
    if(!e->annuleur||!e->finition){echo_fermer(e);return NULL;}
    speex_echo_ctl(e->annuleur,SPEEX_ECHO_SET_SAMPLING_RATE,&f);
    speex_preprocess_ctl(e->finition,SPEEX_PREPROCESS_SET_ECHO_STATE,e->annuleur);
    speex_preprocess_ctl(e->finition,SPEEX_PREPROCESS_SET_DENOISE,&non);
    speex_preprocess_ctl(e->finition,SPEEX_PREPROCESS_SET_ECHO_SUPPRESS,&db);
    speex_preprocess_ctl(e->finition,SPEEX_PREPROCESS_SET_ECHO_SUPPRESS_ACTIVE,&dba);
    return e;
}
void echo_fermer(Echo *e){
    if(!e)return;
    if(e->annuleur)speex_echo_state_destroy(e->annuleur);
    if(e->finition)speex_preprocess_state_destroy(e->finition);
    if(e->haut.r)speex_resampler_destroy(e->haut.r);
    if(e->micro.r)speex_resampler_destroy(e->micro.r);
    pthread_mutex_destroy(&e->verrou);free(e);
}
static bool regler(Voie *v,double f){
    if(v->r&&v->f==f)return true;
    if(v->r)speex_resampler_destroy(v->r);
    int err=0;v->f=f;v->r=speex_resampler_init(1,(spx_uint32_t)lround(f),ECHO_FREQUENCE,4,&err);
    if(v->r)speex_resampler_skip_zeros(v->r);
    return v->r!=NULL;
}
/* Ramène un morceau à 16 kHz dans e->tampon. */
static size_t ramener(Echo *e,Voie *v,const float **x,size_t *n,size_t pas){
    float bloc[1024];size_t k=*n<1024?*n:1024;
    for(size_t i=0;i<k;i++)bloc[i]=(*x)[i*pas];
    spx_uint32_t entre=(spx_uint32_t)k,sort=BLOC;
    speex_resampler_process_float(v->r,0,bloc,&entre,e->tampon,&sort);
    if(!entre)entre=(spx_uint32_t)k;
    *x+=entre*pas;*n-=entre;return sort;
}
static int16_t entier(float v){v*=32768.f;return (int16_t)(v>32767?32767:v<-32768?-32768:lrintf(v));}
void echo_reference(Echo *e,const float *x,size_t n,size_t pas,double f,double t){
    if(!e||!x||!n||f<8000)return;
    pthread_mutex_lock(&e->verrou);
    if(regler(&e->haut,f)){
        int64_t i=llround(t*ECHO_FREQUENCE);
        if(!e->refVue||i<e->refFin-SAUT||i>e->refFin+ANNEAU){memset(e->anneau,0,sizeof e->anneau);e->refFin=i;e->refVue=true;}
        else if(i>e->refFin+SAUT)while(e->refFin<i)e->anneau[(e->refFin++)&(ANNEAU-1)]=0;
        while(n){size_t k=ramener(e,&e->haut,&x,&n,pas);for(size_t j=0;j<k;j++)e->anneau[(e->refFin++)&(ANNEAU-1)]=entier(e->tampon[j]);}
    }
    pthread_mutex_unlock(&e->verrou);
}
static size_t trame(Echo *e,const float *x,int64_t i,float *sortie,Presence *p){
    float net[T];int16_t mic[T],ref[T],out[T];double a=0,b=0,c=0;
    for(int j=0;j<T;j++){
        int64_t k=i+AVANCE+j;mic[j]=entier(x[j]);
        ref[j]=e->refVue&&k<e->refFin&&k>=e->refFin-ANNEAU?e->anneau[k&(ANNEAU-1)]:0;
        a+=(double)mic[j]*mic[j];c+=(double)ref[j]*ref[j];
    }
    speex_echo_cancellation(e->annuleur,mic,ref,out);
    for(int j=0;j<T;j++)b+=(double)out[j]*out[j];
    speex_preprocess_run(e->finition,out);
    for(int j=0;j<T;j++)net[j]=out[j]/32768.f;
    const double z=T*32768.*32768.;
    e->eMicro+=.35f*((float)(a/z)-e->eMicro);e->eReste+=.35f*((float)(b/z)-e->eReste);
    e->eRef=fmaxf((float)(c/z),e->eRef*.93f);   /* l’écho traîne un peu après la fin de la phrase */
    /* Une fois l’écho retiré, il ne reste presque rien, sauf si quelqu’un d’autre parle. */
    e->fond=fminf(fmaxf(e->fond,1e-9f)*1.001f,e->eReste);
    bool la=e->eReste>.0025f*.0025f&&e->eReste>4*e->fond&&(e->eRef<1e-7f||e->eReste>.32f*e->eMicro);
    e->histoire=(e->histoire<<1|la)&0xFFFFu;
    p->niveau=fmaxf(p->niveau,sqrtf(e->eReste));
    bool echo=e->eRef>=1e-7f;
    if(__builtin_popcount(e->histoire&0xFFu)>=5)e->ouvert=SOUFFLE;
    else if(e->ouvert)e->ouvert--;
    p->proche|=e->ouvert>SOUFFLE-15;
    e->calme=echo?0:e->calme+1;
    size_t k=0;
    if(e->retenues==RETENUE||e->calme>60){   /* JARVIS s’est tu : plus rien à retenir */
        int sort=e->calme>60?e->retenues:1;
        for(int r=0;r<sort;r++,k+=T)for(int j=0;j<T;j++)sortie[k+j]=e->avecEcho[r]&&!e->ouvert?0:e->retenue[r][j];
        memmove(e->retenue,e->retenue+sort,(size_t)(e->retenues-sort)*sizeof e->retenue[0]);
        memmove(e->avecEcho,e->avecEcho+sort,(size_t)(e->retenues-sort)*sizeof(bool));e->retenues-=sort;
    }
    if(e->calme>60){memcpy(sortie+k,net,sizeof net);k+=T;}
    else{memcpy(e->retenue[e->retenues],net,sizeof net);e->avecEcho[e->retenues++]=echo;}
    return k;
}
size_t echo_micro(Echo *e,const float *x,size_t n,size_t pas,double f,double t,float *sortie,size_t max,Presence *p){
    p->niveau=0;p->proche=false;
    if(!e||!x||!n||f<8000)return 0;
    size_t faits=0;
    pthread_mutex_lock(&e->verrou);
    if(regler(&e->micro,f)){
        int64_t i=llround(t*ECHO_FREQUENCE),fin=e->debut+(int64_t)e->enFile;
        if(!e->micVu||llabs(i-fin)>SAUT){e->debut=i-(int64_t)e->enFile;e->micVu=true;}
        while(n){
            size_t k=ramener(e,&e->micro,&x,&n,pas);
            if(e->enFile+k>FILE_MAX){size_t trop=e->enFile+k-FILE_MAX;memmove(e->file,e->file+trop,(e->enFile-trop)*sizeof(float));e->enFile-=trop;e->debut+=(int64_t)trop;}
            memcpy(e->file+e->enFile,e->tampon,k*sizeof(float));e->enFile+=k;
        }
        fin=e->debut+(int64_t)e->enFile;size_t lu=0;
        /* La référence arrive par paquets : on l’attend un court instant, sauf si JARVIS ne joue plus rien. */
        bool muet=!e->refVue||fin-e->refFin>ATTENTE;
        while(e->enFile-lu>=T&&faits+T*(RETENUE+1)<=max&&(muet||e->debut+(int64_t)lu+AVANCE+T<=e->refFin||e->enFile-lu>ATTENTE+T)){
            faits+=trame(e,e->file+lu,e->debut+(int64_t)lu,sortie+faits,p);lu+=T;
        }
        memmove(e->file,e->file+lu,(e->enFile-lu)*sizeof(float));e->enFile-=lu;e->debut+=(int64_t)lu;
    }
    pthread_mutex_unlock(&e->verrou);
    return faits;
}
