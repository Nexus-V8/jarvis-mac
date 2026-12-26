#include "VoixIA.h"
#include "VoixIA/c-api.h"
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#ifdef __APPLE__
#define SUFFIXE "dylib"
#else
#define SUFFIXE "so"
#endif
struct VoixIA {
    const SherpaOnnxOfflineTts *moteur;
    __typeof__(&SherpaOnnxOfflineTtsGenerateWithConfig) generer;
    __typeof__(&SherpaOnnxDestroyOfflineTtsGeneratedAudio) liberer;
};
VoixIA *voixia_ouvrir(const char *dossier){
    enum {N=7};
    static const char *const noms[N]={"duration_predictor.int8.onnx","text_encoder.int8.onnx","vector_estimator.int8.onnx","vocoder.int8.onnx","tts.json","unicode_indexer.bin","voice.bin"};
    char f[N][1200],lib[1200];
    if(strlen(dossier)>1000)return NULL;
    for(int i=0;i<N;i++){snprintf(f[i],sizeof f[i],"%s/modele/%s",dossier,noms[i]);if(access(f[i],R_OK))return NULL;}
    snprintf(lib,sizeof lib,"%s/lib/libsherpa-onnx-c-api." SUFFIXE,dossier);
    /* Chargée à la demande : sans le pack voix, JARVIS démarre normalement. */
    void *h=dlopen(lib,RTLD_NOW|RTLD_LOCAL);
    if(!h)return NULL;
    __typeof__(&SherpaOnnxCreateOfflineTts) creer=(__typeof__(creer))dlsym(h,"SherpaOnnxCreateOfflineTts");
    VoixIA *v=calloc(1,sizeof *v);
    if(!v||!creer){free(v);return NULL;}
    v->generer=(__typeof__(v->generer))dlsym(h,"SherpaOnnxOfflineTtsGenerateWithConfig");
    v->liberer=(__typeof__(v->liberer))dlsym(h,"SherpaOnnxDestroyOfflineTtsGeneratedAudio");
    SherpaOnnxOfflineTtsConfig c;memset(&c,0,sizeof c);
    c.model.num_threads=4;c.model.provider="cpu";c.max_num_sentences=1;c.silence_scale=0.2f;
    SherpaOnnxOfflineTtsSupertonicModelConfig *s=&c.model.supertonic;
    s->duration_predictor=f[0];s->text_encoder=f[1];s->vector_estimator=f[2];s->vocoder=f[3];s->tts_json=f[4];s->unicode_indexer=f[5];s->voice_style=f[6];
    if(v->generer&&v->liberer)v->moteur=creer(&c);
    if(!v->moteur){free(v);return NULL;}
    return v;
}
float *voixia_dire(VoixIA *v,const char *texte,int locuteur,float vitesse,int *nombre,int *frequence){
    if(!v||!texte||!*texte)return NULL;
    SherpaOnnxGenerationConfig g;memset(&g,0,sizeof g);
    g.sid=locuteur;g.speed=vitesse;g.num_steps=8;g.silence_scale=0.2f;g.extra="{\"lang\":\"fr\"}";
    const SherpaOnnxGeneratedAudio *a=v->generer(v->moteur,texte,&g,NULL,NULL);
    float *r=NULL;
    if(a&&a->n>0&&(r=malloc(sizeof(float)*(size_t)a->n))){memcpy(r,a->samples,sizeof(float)*(size_t)a->n);*nombre=a->n;*frequence=a->sample_rate;}
    if(a)v->liberer(a);
    return r;
}
