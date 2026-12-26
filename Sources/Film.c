#include "Film.h"
#include <math.h>
#include <stdbool.h>
#include <stdlib.h>
#define IMG(i) (g+(long)(i)*FILM_TAILLE)
/* Écart moyen entre deux images, en ne regardant que les points utiles (tous si utile est NULL). */
static float ecart(const unsigned char *a,const unsigned char *b,const bool *utile){
    long s=0,k=0;
    for(int i=0;i<FILM_TAILLE;i++)if(!utile||utile[i]){s+=abs(a[i]-b[i]);k++;}
    return k?(float)s/(float)k:0;
}
/* Le début est-il en train de repasser ? Les SUITE dernières secondes sont comparées aux premières, avec tous les décalages
   possibles : la vidéo ne recommence jamais pile au moment d’une miniature. */
static bool recommence(const unsigned char *g,int n){
    enum{R=FILM_RYTHME,SUITE=6,JEU=2*R};
    if(n<(2*SUITE+4)*R)return false;
    // Le décor immobile autour de la vidéo ne prouve rien : on regarde seulement ce qui bouge.
    bool utile[FILM_TAILLE];int points=0;double agite=0;
    for(int i=0;i<FILM_TAILLE;i++){
        double s=0,c=0;for(int k=0;k<n;k++){double v=IMG(k)[i];s+=v;c+=v*v;}
        double e=sqrt(fmax(0,c/n-(s/n)*(s/n)));utile[i]=e>9;if(utile[i]){points++;agite+=e;}
    }
    if(points<24)return false;
    float normal=(float)(agite/points);int fin=n-1-(SUITE-1)*R;
    for(int o=0;o<JEU;o++){
        int pareils=0;float total=0;
        for(int k=0;k<SUITE&&pareils+SUITE-k>=SUITE-1;k++){float e=ecart(IMG(o+k*R),IMG(fin+k*R),utile);total+=e;pareils+=e<.36f*normal;}
        if(pareils<SUITE-1||total>.36f*normal*SUITE)continue;
        // Juste avant, c’était autre chose, et le début lui-même n’est pas un plan fixe : sinon tout se ressemble.
        int avant=0,vivant=0;
        for(int k=1;k<=3;k++)avant+=fin-k*R>=SUITE*R&&ecart(IMG(o),IMG(fin-k*R),utile)>.6f*normal;
        for(int k=1;k<SUITE;k++)vivant+=ecart(IMG(o),IMG(o+k*R),utile)>.25f*normal;
        if(avant>=2&&vivant>=1)return true;
    }
    return false;
}
EtatFilm film_etat(const unsigned char *g,const float *son,int n){
    enum{CALME=10*FILM_RYTHME};
    if(recommence(g,n))return FILM_BOUCLE;
    if(n>=CALME+5*FILM_RYTHME){
        bool immobile=true;
        for(int k=n-CALME;k<n&&immobile;k++)if(son[k]>.002f||ecart(IMG(k),IMG(n-1),NULL)>1.5f)immobile=false;
        if(immobile)return FILM_FINI;
    }
    return FILM_CONTINUE;
}
int film_choisir(const unsigned char *g,int n,int max,int *choix){
    int c=0;
    for(int b=0;b<max&&n>0;b++){
        int de=(int)((long)b*n/max),a=(int)((long)(b+1)*n/max),mieux=-1;float haut=-1;
        for(int i=de;i<a;i++){
            float e=c?ecart(IMG(i),IMG(choix[c-1]),NULL):255;
            if(e>haut){haut=e;mieux=i;}
        }
        if(mieux>=0&&(!c||haut>1.2f))choix[c++]=mieux;   /* deux images identiques n’apprennent rien */
    }
    return c;
}
int film_noir(const unsigned char *g,int n){
    if(n<1)return 0;
    long clairs=0;for(long i=0;i<(long)n*FILM_TAILLE;i++)clairs+=g[i]>26;
    return clairs<(long)n*FILM_TAILLE/200;
}
void film_miniature(const unsigned char *b,int l,int h,long pas,unsigned char *g){
    enum{FIN=6};   /* trente-six points par case suffisent */
    for(int y=0;y<FILM_COTE;y++)for(int x=0;x<FILM_COTE;x++){
        long s=0;
        for(int j=0;j<FIN;j++){
            int v=(int)(((long)(y*FIN+j)*2+1)*h/(2*FILM_COTE*FIN));
            for(int i=0;i<FIN;i++){
                int u=(int)(((long)(x*FIN+i)*2+1)*l/(2*FILM_COTE*FIN));
                const unsigned char *p=b+v*pas+(long)u*4;s+=29*p[0]+150*p[1]+77*p[2];
            }
        }
        g[y*FILM_COTE+x]=(unsigned char)(s/(256*FIN*FIN));
    }
}
