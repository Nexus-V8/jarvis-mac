# -*- coding: utf-8 -*-
# Ce que JARVIS fait tourner dans Blender, sans fenêtre, enfermé dans une bulle (Sources/Studio.m). Jamais écrit par une IA.
#   construire                          : lance main.py, le script du Vidéaste, et enregistre scene.blend. Seule étape où tourne un texte venu d'un modèle :
#                                         elle se passe dans la bulle la plus fermée (studio.sb), sans carte graphique.
#   photos moteur                       : rouvre scene.blend, la mesure et la photographie
#   filmer moteur de a pas largeur hauteur echantillons secondes : calcule les images, et s'arrête à l'heure dite
#   monter de a pas ips                 : assemble les images en film.mp4
# moteur : « rapide » (EEVEE, avec la carte graphique, bulle studio-images.sb) ou « sur » (Cycles, sans elle, bulle studio.sb).
# Il répond par une seule ligne, après la marque @@STUDIO@@.
import json, os, resource, sys, threading, time, traceback, warnings

warnings.simplefilter('ignore')
import bpy

ICI, *MOTS = sys.argv[sys.argv.index('--') + 1:]
DEBUT = time.time()
MAX_SECONDES, MOMENTS = 90, 16
for quoi, combien in ((resource.RLIMIT_FSIZE, 400 << 20), (resource.RLIMIT_CORE, 0), (resource.RLIMIT_NOFILE, 512)):
    resource.setrlimit(quoi, (combien, combien))


# JARVIS est parti, ou un script tourne en rond : personne ne doit laisser Blender chauffer tout seul.
def veiller():
    while os.getppid() != 1:
        time.sleep(2)
    os._exit(9)


threading.Thread(target=veiller, daemon=True).start()


def rendre(**j):
    sys.stdout.flush()
    sys.stderr.flush()
    print('\n@@STUDIO@@' + json.dumps(j, ensure_ascii=False), flush=True)


def sortir(code):
    sys.stdout.flush()
    sys.stderr.flush()
    os._exit(code)


def chemin(nom):
    return os.path.join(ICI, nom)


def forme(s):   # le format voulu par le Vidéaste : debout pour un téléphone, carré, ou couché
    l, h = s.render.resolution_x, s.render.resolution_y
    return 'vertical' if h > l else 'carre' if h == l else 'paysage'


def tailler(f, grand, petit):
    return {'vertical': (petit, grand), 'carre': (petit, petit)}.get(f, (grand, petit))


def regler(s, moteur, largeur, hauteur, echantillons):
    r = s.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = largeur, hauteur, 100
    r.pixel_aspect_x = r.pixel_aspect_y = 1
    r.use_border = r.use_sequencer = False
    r.use_compositing = bool(s.compositing_node_group)   # la lueur autour de ce qui brille
    r.film_transparent = False
    r.image_settings.media_type = 'IMAGE'
    r.image_settings.file_format = 'JPEG'
    r.image_settings.quality = 92
    if moteur == 'rapide':
        r.engine = 'BLENDER_EEVEE'
        s.eevee.taa_render_samples, s.eevee.use_raytracing = echantillons, True
        return
    r.engine, r.use_persistent_data = 'CYCLES', True
    c = s.cycles
    c.device, c.samples, c.use_adaptive_sampling = 'CPU', echantillons, True
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transparent_max_bounces = 4, 2, 2, 6
    c.caustics_reflective = c.caustics_refractive = False


def photographier(s, image, nom):
    s.frame_set(image)
    # Un plan commence quand son marqueur arrive : Blender ne change de caméra tout seul que dans un vrai rendu d'animation.
    m = [m for m in s.timeline_markers if m.camera and m.frame <= image]
    if m:
        s.camera = max(m, key=lambda m: m.frame).camera
    s.render.filepath = chemin(nom)
    bpy.ops.render.render(write_still=True)


def pixels(nom):
    import numpy as np
    i = bpy.data.images.load(chemin(nom), check_existing=False)
    l, h = i.size
    a = np.empty(l * h * 4, dtype=np.float32)
    i.pixels.foreach_get(a)
    bpy.data.images.remove(i)
    return a.reshape(h, l, 4)


def reduire(p):
    import numpy as np
    x = max(1, round(max(p.shape[:2]) / 640))
    h, l = p.shape[0] // x * x, p.shape[1] // x * x
    return np.ascontiguousarray(p[:h, :l].reshape(h // x, x, l // x, x, 4).mean(axis=(1, 3)))


def planche(tuiles, nom):
    # Quatre petites images côte à côte : la première en haut à gauche.
    import numpy as np
    h, l = tuiles[0].shape[:2]
    g = np.zeros((h * 2 + 6, l * 2 + 6, 4), dtype=np.float32)
    g[..., 3] = 1
    for k, t in enumerate(tuiles[:4]):
        y, x = (h + 6 if k < 2 else 0), (l + 6 if k % 2 else 0)
        g[y:y + h, x:x + l] = t
    i = bpy.data.images.new('planche', g.shape[1], g.shape[0])
    i.pixels.foreach_set(g.ravel())
    i.file_format = 'JPEG'
    i.save(filepath=chemin(nom), quality=88)
    bpy.data.images.remove(i)


def planches(tuiles, legendes):
    vues = []
    for i in range(0, len(tuiles), 4):
        vues.append(' ; '.join(('en haut à gauche', 'en haut à droite', 'en bas à gauche', 'en bas à droite')[k] + ', ' + x for k, x in enumerate(legendes[i:i + 4])))
        planche(tuiles[i:i + 4], 'photo-%d.jpg' % len(vues))
    return vues


def plans(s):
    m = sorted((m for m in s.timeline_markers if m.camera and m.frame <= s.frame_end), key=lambda m: m.frame)
    l = [[max(s.frame_start, a.frame), (m[i + 1].frame - 1 if i + 1 < len(m) else s.frame_end)] for i, a in enumerate(m)]
    l = [x for x in l if x[1] >= x[0]]
    if not l:
        return [[s.frame_start, s.frame_end]] if s.camera else []
    l[0][0] = s.frame_start
    return l


def moments(l):
    # Deux instants par plan, pour voir le mouvement. Un seul plan : quatre instants. Beaucoup de plans : un seul chacun.
    if len(l) == 1:
        a, b = l[0]
        return [(1, a + round((b - a) * k)) for k in (.08, .36, .64, .94)]
    parts = (.25, .8) if len(l) * 2 <= MOMENTS else (.55,)
    t = [(i + 1, a + round((b - a) * k)) for i, (a, b) in enumerate(l) for k in parts]
    return t if len(t) <= MOMENTS else [t[round(i * (len(t) - 1) / (MOMENTS - 1))] for i in range(MOMENTS)]


def construire():
    import runpy
    os.chdir(ICI)
    sys.path.insert(0, ICI)
    sys.argv = ['main.py']
    try:
        runpy.run_path(chemin('main.py'), run_name='__main__')
    except SystemExit:
        pass
    s = bpy.context.scene
    for t in list(bpy.data.texts):
        bpy.data.texts.remove(t)          # aucun programme ne reste caché dans le fichier de l’utilisateur
    soucis = []
    if s.frame_end <= s.frame_start:
        soucis.append("La scène n'a pas de durée : règle frame_start et frame_end.")
    ips = s.render.fps / (s.render.fps_base or 1)
    secondes = (s.frame_end - s.frame_start + 1) / ips
    if secondes > MAX_SECONDES:
        soucis.append('Le film dure %d secondes : %d au plus.' % (secondes, MAX_SECONDES))
    if not any(o.type == 'CAMERA' for o in s.objects) or not plans(s):
        soucis.append("Il n'y a aucune caméra active : on ne peut rien filmer.")
    if soucis:
        rendre(soucis=soucis)
        sortir(0)
    regler(s, 'rapide', *tailler(forme(s), 1920, 1080), 32)
    bpy.ops.wm.save_as_mainfile(filepath=chemin('scene.blend'), compress=True)
    rendre(soucis=[])


def ouvrir():
    bpy.ops.wm.open_mainfile(filepath=chemin('scene.blend'), use_scripts=False)
    return bpy.context.scene


def photos(moteur):   # ce qu'on photographie est ce qui sera filmé et donné à l’utilisateur
    s = ouvrir()
    soucis, ips = [], s.render.fps / (s.render.fps_base or 1)
    secondes = (s.frame_end - s.frame_start + 1) / ips
    l, bouge, avant, tuiles, legendes, cout = plans(s), set(), {}, [], [], []
    f = forme(s)
    regler(s, moteur, *(tailler(f, 1280, 720) + (32,) if moteur == 'rapide' else tailler(f, 640, 360) + (16,)))
    for numero, image in moments(l):
        a = time.time()
        photographier(s, image, 'tuile.jpg')
        cout.append(time.time() - a)
        p = reduire(pixels('tuile.jpg'))
        seconde = (image - s.frame_start) / ips
        if float(p[..., :3].mean()) < .012 and float((p[..., :3].max(axis=2) > .35).mean()) < .0015:   # un plan de nuit peut être sombre, s’il y a quelque chose à voir
            soucis.append('À %.1f s (plan %d), l’image est toute noire : ajoute de la lumière, ou vérifie où regarde la caméra.' % (seconde, numero))
        elif float(p[..., :3].std()) < .006 and float(p[..., :3].max()) < .35:
            soucis.append('À %.1f s (plan %d), on ne voit qu’une couleur unie : la caméra ne regarde pas la scène, ou elle est dans un objet.' % (seconde, numero))
        tuiles.append(p)
        legendes.append('plan %d à %.1f s' % (numero, seconde))
        for o in s.objects:
            k = tuple(round(v, 3) for r in o.matrix_world for v in r)
            loin = max(abs(x - y) for x, y in zip(avant.setdefault(o.name, k), k))
            # Une image de cinéma peut montrer un objet immobile autour duquel la caméra avance. Son petit tremblement « à la main » ne compte pas.
            if loin > .12 if o.type == 'CAMERA' and s.get('cinema') else loin and o.type != 'CAMERA':
                bouge.add(o.name)
    if not bouge:
        soucis.append('Rien ne bouge : aucun objet n’est animé. Pose des images clés.')
    vues = planches(tuiles, legendes)
    cout = sorted(cout[1:] or cout)   # la première image prépare la carte graphique : elle ne dit rien de la vitesse
    rendre(soucis=soucis[:6], moteur=moteur, vues=vues, plans=len(l), de=s.frame_start, a=s.frame_end, ips=round(ips, 3), secondes=round(secondes, 1), format=f,
           objets=len(s.objects), bouge=len(bouge), cout=round(cout[len(cout) // 2], 3), ms=int((time.time() - DEBUT) * 1000))


def filmer(moteur, de, a, pas, largeur, hauteur, echantillons, limite):
    s = ouvrir()
    regler(s, moteur, largeur, hauteur, echantillons)
    n, i = 0, de
    while i <= a and time.time() - DEBUT < limite:
        photographier(s, i, 'image-%05d.jpg' % i)
        n, i = n + 1, i + pas
    rendre(faites=n, suivante=i, ms=int((time.time() - DEBUT) * 1000))


def monter(de, a, pas, ips):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    l = ['image-%05d.jpg' % i for i in range(de, a + 1, pas) if os.path.isfile(chemin('image-%05d.jpg' % i))]
    if not l:
        raise RuntimeError('Aucune image à monter.')
    i = bpy.data.images.load(chemin(l[0]))
    s.render.resolution_x, s.render.resolution_y = i.size
    s.render.resolution_percentage = 100
    s.render.fps, s.render.fps_base = int(ips), 1
    s.view_settings.view_transform = 'Standard'   # les images sont déjà développées
    e = s.sequence_editor_create()
    b = e.strips.new_image('film', chemin(l[0]), 1, 1)
    for n in l[1:]:
        b.elements.append(n)
    b.frame_final_duration = len(l)
    s.frame_start, s.frame_end = 1, len(l)
    r = s.render
    r.use_sequencer, r.use_compositing = True, False
    r.image_settings.media_type = 'VIDEO'
    r.image_settings.file_format = 'FFMPEG'
    r.ffmpeg.format, r.ffmpeg.codec, r.ffmpeg.constant_rate_factor, r.ffmpeg.audio_codec = 'MPEG4', 'H264', 'HIGH', 'NONE'
    r.use_file_extension = False
    r.filepath = chemin('film.mp4')
    bpy.ops.render.render(animation=True)
    # Le grand chef regarde le vrai film : huit images prises tout au long, réduites.
    n, tuiles, legendes = min(8, len(l)), [], []
    for k in range(n):
        j = round((k + .5) * len(l) / n - .5)
        tuiles.append(reduire(pixels(l[j])))
        legendes.append('à %.1f s' % (j / ips))
    rendre(vues=planches(tuiles, legendes), images=len(l), octets=os.path.getsize(chemin('film.mp4')), ms=int((time.time() - DEBUT) * 1000))


try:
    if MOTS[0] == 'construire':
        construire()
    elif MOTS[0] == 'photos':
        photos(MOTS[1])
    elif MOTS[0] == 'filmer':
        filmer(MOTS[1], *(int(x) for x in MOTS[2:9]))
    elif MOTS[0] == 'monter':
        monter(*(int(x) for x in MOTS[1:5]))
    sortir(0)
except BaseException:
    traceback.print_exc()
    sortir(7)
