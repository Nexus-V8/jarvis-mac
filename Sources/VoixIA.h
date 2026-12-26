/* Voix créée par une IA, calculée sur l’ordinateur (Supertonic 3 avec sherpa-onnx). C pur : testable hors du Mac. */
#ifndef VOIXIA_H
#define VOIXIA_H
#include <stdbool.h>
typedef struct VoixIA VoixIA;
VoixIA *voixia_ouvrir(const char *dossier);   /* contient lib/ et modele/ ; NULL si quelque chose manque */
/* Son mono entre -1 et 1, à libérer avec free(). NULL en cas d’échec. */
float *voixia_dire(VoixIA *v,const char *texte,int locuteur,float vitesse,int *nombre,int *frequence);
#endif
