/* Annuleur d’écho : retire du micro la voix de JARVIS qui sort du haut-parleur, pour entendre l’utilisateur parler par-dessus.
   Repose sur SpeexDSP (Xiph.org, licence BSD, dossier Speex). C pur : testable hors du Mac. Rien n’est enregistré. */
#ifndef ECHO_H
#define ECHO_H
#include <stdbool.h>
#include <stddef.h>
#define ECHO_FREQUENCE 16000
typedef struct Echo Echo;
typedef struct {
    float niveau;   /* force du son qui reste, entre 0 et 1 */
    bool proche;    /* quelqu’un parle dans la pièce, en plus de JARVIS */
} Presence;
Echo *echo_ouvrir(void);
void echo_fermer(Echo *e);
/* Ce que JARVIS joue. t : instant du premier échantillon, en secondes, sur la même horloge que le micro. */
void echo_reference(Echo *e,const float *x,size_t n,size_t pas,double frequence,double t);
/* Ce que le micro entend. Rend le nombre d’échantillons nettoyés (mono, 16 kHz) écrits dans sortie. */
size_t echo_micro(Echo *e,const float *x,size_t n,size_t pas,double frequence,double t,float *sortie,size_t max,Presence *p);
#endif
