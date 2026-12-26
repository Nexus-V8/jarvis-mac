/* Lecture seule des conversations gardées sur ce Mac par Messages et par WhatsApp (fichiers SQLite).
   Le fichier est ouvert, lu, puis refermé tout de suite : Messages n’aime pas qu’on le garde ouvert. C pur, testable hors du Mac. */
#ifndef BOITES_H
#define BOITES_H
typedef enum { BOITE_OK, BOITE_ABSENTE, BOITE_ACCES, BOITE_INCONNUE } EtatBoite;
/* quoi : im.nonlus, im.fil, im.chats, im.dernier, im.envoyes et pareil avec wa., plus wa.numero.
   texte et nombre complètent la question. Rend du JSON à libérer avec free(), ou NULL. */
char *boite_lire(const char *fichier,const char *quoi,const char *texte,double nombre,EtatBoite *etat);
#endif
