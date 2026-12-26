/* Choisir les images utiles d’une vidéo, et savoir quand elle est finie. Chaque image est une miniature grise.
   C pur, testable hors du Mac. */
#ifndef FILM_H
#define FILM_H
enum { FILM_COTE=32, FILM_TAILLE=FILM_COTE*FILM_COTE, FILM_RYTHME=5 };   /* cinq miniatures par seconde pour suivre la vidéo */
typedef enum { FILM_CONTINUE, FILM_BOUCLE, FILM_FINI } EtatFilm;
/* g : n miniatures à la suite, à FILM_RYTHME par seconde. son : force du son pendant chacune.
   TikTok et les Shorts recommencent tout seuls : c’est la boucle. FINI : dix secondes sans image ni son nouveaux. */
EtatFilm film_etat(const unsigned char *g,const float *son,int n);
/* Au plus max images, réparties sur toute la durée, en préférant celles qui montrent du nouveau. */
int film_choisir(const unsigned char *g,int n,int max,int *choix);
/* Une vidéo protégée (Netflix) se laisse filmer toute noire : vrai si presque rien n’est visible. */
int film_noir(const unsigned char *g,int n);
/* Une image BGRA de l pixels sur h, pas octets par ligne, réduite en miniature. */
void film_miniature(const unsigned char *bgra,int l,int h,long pas,unsigned char *g);
#endif
