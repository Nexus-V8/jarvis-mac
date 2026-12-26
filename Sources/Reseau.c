#include "Reseau.h"
#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <ifaddrs.h>
#include <net/if.h>
#include <netinet/in.h>
#include <poll.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <unistd.h>
int reseau_prive(unsigned ip){return ip>>24==10||ip>>20==(172u<<4|1)||ip>>16==(192u<<8|168);}
static long ici(void){struct timeval t;gettimeofday(&t,NULL);return (long)t.tv_sec*1000+t.tv_usec/1000;}
int reseau_ouverts(unsigned base,int port,int attente,unsigned *trouves,int max){
    enum{PAQUET=48};   /* une application a droit à 256 fichiers ouverts, sockets comprises */
    int n=0;unsigned reseau=base&~255u;
    for(unsigned d=1;d<255&&n<max;d+=PAQUET){
        struct pollfd p[PAQUET];unsigned a[PAQUET];int k=0;
        for(unsigned i=d;i<d+PAQUET&&i<255;i++){
            int s=socket(AF_INET,SOCK_STREAM,0);if(s<0)continue;
            struct sockaddr_in o;memset(&o,0,sizeof o);o.sin_family=AF_INET;o.sin_port=htons((unsigned short)port);o.sin_addr.s_addr=htonl(reseau|i);
            fcntl(s,F_SETFL,fcntl(s,F_GETFL,0)|O_NONBLOCK);
            if(connect(s,(struct sockaddr *)&o,sizeof o)<0&&errno!=EINPROGRESS){close(s);continue;}
            p[k].fd=s;p[k].events=POLLOUT;p[k].revents=0;a[k++]=reseau|i;
        }
        long fin=ici()+attente;int reste=k;
        while(reste>0){
            long t=fin-ici();if(t<=0||poll(p,(nfds_t)k,(int)t)<=0)break;
            for(int i=0;i<k;i++)if(p[i].fd>=0&&p[i].revents){
                int e=0;socklen_t l=sizeof e;
                if((p[i].revents&POLLOUT)&&getsockopt(p[i].fd,SOL_SOCKET,SO_ERROR,&e,&l)==0&&!e&&n<max)trouves[n++]=a[i];
                close(p[i].fd);p[i].fd=-1;reste--;
            }
        }
        for(int i=0;i<k;i++)if(p[i].fd>=0)close(p[i].fd);
    }
    return n;
}
int reseau_maison(int port,int attente,unsigned *trouves,int max){
    struct ifaddrs *l=NULL;unsigned faits[8];int n=0,f=0;
    if(getifaddrs(&l)<0)return 0;
    for(struct ifaddrs *i=l;i&&n<max&&f<8;i=i->ifa_next){
        if(!i->ifa_addr||i->ifa_addr->sa_family!=AF_INET||!(i->ifa_flags&IFF_UP)||(i->ifa_flags&(IFF_LOOPBACK|IFF_POINTOPOINT)))continue;
        struct sockaddr_in o;memcpy(&o,i->ifa_addr,sizeof o);unsigned ip=ntohl(o.sin_addr.s_addr);int vu=!reseau_prive(ip);
        for(int k=0;k<f;k++)if(faits[k]==ip>>8)vu=1;
        if(vu)continue;
        faits[f++]=ip>>8;n+=reseau_ouverts(ip,port,attente,trouves+n,max-n);
    }
    freeifaddrs(l);return n;
}
int reseau_demander(unsigned ip,int port,const char *question,char *reponse,int taille,int attente){
    int s=socket(AF_INET,SOCK_STREAM,0),n=-1;if(s<0)return -1;
#ifdef SO_NOSIGPIPE
    int un=1;setsockopt(s,SOL_SOCKET,SO_NOSIGPIPE,&un,sizeof un);
#endif
#ifndef MSG_NOSIGNAL
#define MSG_NOSIGNAL 0
#endif
    struct sockaddr_in o;memset(&o,0,sizeof o);o.sin_family=AF_INET;o.sin_port=htons((unsigned short)port);o.sin_addr.s_addr=htonl(ip);
    fcntl(s,F_SETFL,fcntl(s,F_GETFL,0)|O_NONBLOCK);
    long fin=ici()+attente;struct pollfd p={s,POLLOUT,0};int e=0;socklen_t l=sizeof e;size_t q=strlen(question);
    if(connect(s,(struct sockaddr *)&o,sizeof o)<0&&errno!=EINPROGRESS)goto fini;
    if(poll(&p,1,attente)<=0||getsockopt(s,SOL_SOCKET,SO_ERROR,&e,&l)<0||e)goto fini;
    if(send(s,question,q,MSG_NOSIGNAL)!=(ssize_t)q)goto fini;
    p.events=POLLIN;
    for(int recu=0;recu<taille-1;){
        long t=fin-ici();if(t<=0||poll(&p,1,(int)t)<=0)break;
        ssize_t x=recv(s,reponse+recu,(size_t)(taille-1-recu),0);if(x<=0)break;
        recu+=(int)x;reponse[recu]=0;
        char *z=strchr(reponse,'\n');if(z){*z=0;n=(int)(z-reponse);break;}
    }
fini:
    close(s);return n;
}
