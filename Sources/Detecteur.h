/* Analyse du son en C pur : présence d’une voix et double claquement de mains.
   Rien n’est enregistré : seules quelques moyennes sont gardées entre deux blocs. */
#ifndef DETECTEUR_H
#define DETECTEUR_H
#include <stdbool.h>
#include <stddef.h>
typedef struct {
    float seuilVoix;      /* niveau minimum d’une voix (0.002 sensible … 0.012 dur) */
    float seuilClaque;    /* crête minimum d’un claquement (0.08 sensible … 0.4 dur) */
    /* état interne */
    double temps, debutClaque, dernierClaque, blocage;
    float plancher, enveloppe, crete, pic, somme, sommeDiff, precedent;
    int echantillons, voixSuite;
    bool enClaque, rejete;
} Detecteur;
typedef struct { bool voix; bool doubleClaque; float niveau; } Mesure;
void detecteur_init(Detecteur *d, float seuilVoix, float seuilClaque);
Mesure detecteur_lire(Detecteur *d, const float *x, size_t n, size_t pas, double frequence);
#endif
