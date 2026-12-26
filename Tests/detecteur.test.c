/* gcc -I../Sources detecteur.test.c ../Sources/Detecteur.c -lm && ./a.out */
#include "Detecteur.h"
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static float b[48000*12]; static double F;
static float r(void){return rand()/(float)RAND_MAX*2-1;}
static void fond(float g){for(int i=0;i<(int)(F*10);i++)b[i]=g*r();}
static void clap(double t,float g){int o=t*F;float lp=0;for(int i=0;i<(int)(F*.08);i++){lp+=.45*(r()-lp);b[o+i]+=g*2*lp*exp(-i/(F*.010));}}
static void voix(double t,double dur,float g){int o=t*F;for(int i=0;i<(int)(F*dur);i++){double s=i/F,e=.5+.5*sin(2*M_PI*4*s);double v=0;for(int h=1;h<12;h++)v+=sin(2*M_PI*130*h*s)/h;b[o+i]+=g*e*v*.5+g*.05*r();}}
static int claps,voixVue;
static void lire(float sc){Detecteur d;detecteur_init(&d,.004f,sc);claps=voixVue=0;int n=F*.1;for(int i=0;i+n<(int)(F*10);i+=n){Mesure m=detecteur_lire(&d,b+i,n,1,F);claps+=m.doubleClaque;voixVue+=m.voix;}}
static int ko; static void ok(int c,const char*s){printf("%s %s (%.0f Hz)\n",c?"ok   ":"ÉCHEC",s,F);ko|=!c;}
int main(void){double fs[]={16000,44100,48000};
 for(int k=0;k<3;k++){F=fs[k];srand(4);
  fond(.001);lire(.2);ok(!claps&&!voixVue,"silence : rien");
  fond(.001);clap(3,.7);clap(3.4,.6);lire(.2);ok(claps==1,"deux claquements : un signal");
  fond(.001);clap(3,.7);lire(.2);ok(!claps,"un seul claquement : rien");
  fond(.001);clap(3,.7);clap(5,.7);lire(.2);ok(!claps,"claquements trop espacés : rien");
  fond(.001);voix(2,4,.5);lire(.2);ok(!claps&&voixVue>25,"voix forte : voix, pas claquement");
  fond(.001);voix(2,3,.03);lire(.2);ok(voixVue>15,"voix faible : détectée");
  fond(.02);lire(.2);{int n=0;Detecteur d;detecteur_init(&d,.004f,.2f);for(int t=0;t<12;t++)for(int i=0;i<100;i++){Mesure m=detecteur_lire(&d,b+(int)(i*F*.1),F*.1,1,F);if(t>8)n+=m.voix;}ok(n==0,"ventilateur continu : finit par être ignoré");}
  fond(.001);for(double t=1;t<9;t+=.12)clap(t,.05);lire(.2);ok(!claps,"clavier : rien");
  fond(.004);clap(3,.5);clap(3.25,.5);lire(.2);ok(claps==1,"claquements rapides avec bruit");
 }return ko;}
