#include "Detecteur.h"
#include <math.h>
#include <string.h>
void detecteur_init(Detecteur *d, float seuilVoix, float seuilClaque){
    memset(d,0,sizeof *d);
    d->seuilVoix=seuilVoix; d->seuilClaque=seuilClaque;
    d->plancher=0.002f; d->dernierClaque=-10; d->blocage=-10;
}
/* Un claquement monte d’un coup, contient beaucoup d’aigus et retombe en moins de 90 ms. */
static bool bloc(Detecteur *d,float rms,float aigus,double duree){
    bool deux=false;
    d->temps+=duree;
    if(!d->enClaque){
        if(d->pic>d->seuilClaque && d->pic>6.f*d->enveloppe && aigus>0.35f && d->temps>d->blocage){
            d->enClaque=true; d->rejete=false; d->debutClaque=d->temps; d->crete=d->pic;
        }
    }else{
        double age=d->temps-d->debutClaque;
        if(d->pic>d->crete)d->crete=d->pic;
        if(age>=0.09){
            d->enClaque=false;
            if(d->pic>0.25f*d->crete){ d->blocage=d->temps+0.25; d->dernierClaque=-10; }  /* son qui dure : voix, musique */
            else{
                double ecart=d->debutClaque-d->dernierClaque;
                if(ecart>=0.16&&ecart<=0.75){ deux=true; d->dernierClaque=-10; d->blocage=d->temps+1.0; }
                else d->dernierClaque=d->debutClaque;
            }
        }
    }
    d->enveloppe+=(d->pic-d->enveloppe)*(d->pic>d->enveloppe?0.12f:0.10f);
    /* Bruit de fond : descend vite, remonte lentement (ventilateur, climatisation). */
    d->plancher+=(rms-d->plancher)*(rms<d->plancher?0.05f:0.0006f);
    if(d->plancher<0.0002f)d->plancher=0.0002f;
    if(rms>d->seuilVoix&&rms>2.2f*d->plancher){ if(d->voixSuite<40)d->voixSuite++; }
    else if(d->voixSuite>0)d->voixSuite--;
    return deux;
}
Mesure detecteur_lire(Detecteur *d,const float *x,size_t n,size_t pas,double f){
    Mesure m={false,false,0};
    if(!x||!n||f<8000)return m;
    int taille=(int)(f*0.005); double total=0;
    for(size_t i=0;i<n;i++){
        float v=x[i*pas]; if(!isfinite(v))v=0;
        float a=fabsf(v),e=v-d->precedent; d->precedent=v;
        if(a>d->pic)d->pic=a;
        d->somme+=v*v; d->sommeDiff+=e*e; total+=v*v;
        if(++d->echantillons>=taille){
            float rms=sqrtf(d->somme/d->echantillons);
            /* corrigé pour rester comparable entre 16, 44,1 et 48 kHz */
            float aigus=d->somme>1e-9f?(d->sommeDiff/d->somme)*(float)(f/48000.0):0;
            if(bloc(d,rms,aigus*4.f,d->echantillons/f))m.doubleClaque=true;
            if(d->voixSuite>=6)m.voix=true;
            d->echantillons=0; d->pic=0; d->somme=0; d->sommeDiff=0;
        }
    }
    m.niveau=(float)sqrt(total/n);
    return m;
}
