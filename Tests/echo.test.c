/* D’abord : for f in mdf preprocess filterbank fftwrap smallft resample; do gcc -O2 -w -DHAVE_CONFIG_H -I../Sources/Speex -c ../Sources/Speex/$f.c; done
   Puis : gcc -I../Sources -I../Sources/Speex echo.test.c ../Sources/Echo.c *.o -lm -lpthread && ./a.out */
#include "Echo.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define F 48000
#define N (F*14)
static float jarvis[N],lui[N],micro[N],sortie[N];static int ko;
static void ok(int c,const char *s){printf("%s %s\n",c?"ok   ":"ÉCHEC",s);ko|=!c;}
static float r(void){return rand()/(float)RAND_MAX*2-1;}
/* Du bruit découpé en syllabes, avec sa propre couleur. */
static void parler(float *x,double de,double a,float g,double rythme,float couleur){float b=0;for(int i=de*F;i<a*F;i++){b+=couleur*(r()-b);double e=sin(M_PI*rythme*i/F);x[i]+=g*b*(float)(e*e)*(sin(2*M_PI*.31*i/F)>-.7);}}
static size_t passer(int pr,int pm,double *presence,double de,double a){
    Echo *e=echo_ouvrir();size_t ir=0,im=0,n=0;double vus=0,tous=0,vu=-9;
    while(im<N){double tr=(ir+pr)/(double)F,tm=(im+pm)/(double)F;Presence p;
        if(ir<N&&tr<=tm){size_t k=N-ir<(size_t)pr?N-ir:(size_t)pr;echo_reference(e,jarvis+ir,k,1,F,500+ir/(double)F);ir+=k;}
        else{size_t k=N-im<(size_t)pm?N-im:(size_t)pm;n+=echo_micro(e,micro+im,k,1,F,500+im/(double)F,sortie+n,N-n,&p);if(p.proche)vu=tm;if(tm>de&&tm<a){tous++;vus+=tm-vu<.15;}im+=k;}}
    echo_fermer(e);*presence=tous?vus/tous:0;return n;
}
static double force(double de,double a){double s=0;int i,d=de*16000,f=a*16000;for(i=d;i<f;i++)s+=sortie[i]*sortie[i];return sqrt(s/(f-d));}
/* Ce que la même personne donnerait seule, ramené à la même mesure. */
static double vrai(double de,double a){double s=0;int i,d=de*F,f=a*F;float b=0;for(i=d;i<f;i++){b+=.65f*(lui[i]-b);s+=b*b;}return sqrt(s/(f-d));}
static void piece(void){memset(micro,0,sizeof micro);for(int i=0;i<N;i++){float v=0;static const int d[]={2400,2710,3333,4100,5200};static const float g[]={.5f,-.2f,.14f,.08f,-.05f};for(int k=0;k<5;k++)if(i>=d[k])v+=g[k]*jarvis[i-d[k]];micro[i]=v+lui[i]+.0004f*r();}}
int main(void){double p;int paquets[][2]={{4800,4800},{1024,2048},{4410,512}};
    for(int k=0;k<3;k++){srand(7);memset(jarvis,0,sizeof jarvis);memset(lui,0,sizeof lui);
        parler(jarvis,.5,10,.5f,3.1,.5f);piece();passer(paquets[k][0],paquets[k][1],&p,3.5,9.5);
        ok(p==0&&force(3.5,9)<1e-4,"il parle seul : silence total, personne d’autre");
        parler(lui,6,8,.25f,4.3,.3f);piece();passer(paquets[k][0],paquets[k][1],&p,6.6,7.9);
        ok(p>.3&&force(6.3,8)>.7*vrai(6.3,8),"quelqu’un parle par-dessus : entendu");ok(force(3.5,5.5)<1e-4,"et le silence d’avant reste un silence");
        parler(lui,11,13,.2f,4.3,.3f);piece();size_t n=passer(paquets[k][0],paquets[k][1],&p,11.5,12.9);
        ok(force(11.6,12.9)>.7*vrai(11.6,12.9)&&n>13.5*16000,"après sa réponse : le micro passe normalement");}
    memset(jarvis,0,sizeof jarvis);memset(lui,0,sizeof lui);parler(lui,1,12,.2f,4,.3f);memcpy(micro,lui,sizeof lui);
    Echo *e=echo_ouvrir();Presence q;size_t n=0;for(int i=0;i+2048<=N;i+=2048)n+=echo_micro(e,micro+i,2048,1,F,9+i/(double)F,sortie+n,N-n,&q);echo_fermer(e);ok(n>13.5*16000&&force(2,11)>.8*vrai(2,11),"sans haut-parleur : rien n’est retiré");
    return ko;}
