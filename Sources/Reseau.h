/* Qui répond sur ce port, dans le réseau de la maison ? Et poser une question d’une ligne. C pur, testable hors du Mac. */
#ifndef RESEAU_H
#define RESEAU_H
/* base : une adresse du réseau (ordre machine). Essaie les 254 adresses voisines, par paquets. Rend le nombre trouvé, au plus max. */
int reseau_ouverts(unsigned base,int port,int attente_ms,unsigned *trouves,int max);
/* La même question sur chaque réseau de la maison où ce Mac est branché. */
int reseau_maison(int port,int attente_ms,unsigned *trouves,int max);
/* Pose une question d’une ligne, attend une réponse d’une ligne. Rend sa longueur, ou -1. */
int reseau_demander(unsigned ip,int port,const char *question,char *reponse,int taille,int attente_ms);
/* Une adresse de maison : 10.x, 172.16 à 31, 192.168.x. */
int reseau_prive(unsigned ip);
#endif
