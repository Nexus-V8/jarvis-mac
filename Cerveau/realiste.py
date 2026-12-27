# -*- coding: utf-8 -*-
"""La boîte à outils « image de cinéma » des Vidéastes de JARVIS, pour Blender 5 : des matières vraies, des reflets, une planète, une voiture,
les modèles 3D posés par l'utilisateur, des lumières de studio et des caméras avec flou de profondeur.
Elle contient aussi toute la boîte à outils « figurines ». Temps en secondes, 1 unité = 1 mètre, z est le haut, l'avant d'un objet regarde vers -Y."""
import os
import unicodedata
import figurines as _f
from figurines import *
from mathutils import Matrix
from mathutils.bvhtree import BVHTree

FORMATS = {'vertical': (1080, 1920), 'paysage': (1920, 1080), 'carre': (1080, 1080)}
REFLETS = ('city', 'courtyard', 'forest', 'interior', 'night', 'studio', 'sunrise', 'sunset')
_vraies = {}


# ---------- le lieu ----------
def cinema(duree, format='paysage', reflets='studio', force=0.6, fond=(0, 0, 0), ips=24, contraste='fort', halo=0.35, flou=True):
    """À appeler en premier, à la place de scene(). format : 'vertical', 'paysage' ou 'carre'. reflets : le lieu qui se reflète dans les objets
    ('studio', 'city', 'sunset', 'night'…), sans se voir derrière. fond : la couleur derrière. halo : la lueur autour de ce qui brille."""
    s = _f.scene(duree, ciel=(0, 0, 0), sol=None, soleil=0, ips=ips)
    _vraies.clear()
    s['cinema'] = 1   # studio.py : ici, une caméra qui avance suffit
    s.render.resolution_x, s.render.resolution_y = FORMATS.get(format, FORMATS['paysage'])
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = {'doux': 'AgX - Base Contrast', 'fort': 'AgX - High Contrast', 'tres fort': 'AgX - Very High Contrast'}.get(contraste, 'AgX - High Contrast')
    s.render.use_motion_blur, s.render.motion_blur_shutter = bool(flou), 0.4
    a = s.world.node_tree
    n, l = a.nodes, a.links
    base = n.get('Background')
    base.inputs[0].default_value, base.inputs[1].default_value = (*fond, 1), 1
    p = os.path.join(bpy.utils.system_resource('DATAFILES'), 'studiolights', 'world', '%s.exr' % (reflets if reflets in REFLETS else 'studio'))
    if force > 0 and os.path.isfile(p):
        t, b, q, m = n.new('ShaderNodeTexEnvironment'), n.new('ShaderNodeBackground'), n.new('ShaderNodeLightPath'), n.new('ShaderNodeMixShader')
        t.image = bpy.data.images.load(p)
        t.image.pack()
        b.inputs[1].default_value = force
        l.new(t.outputs[0], b.inputs[0])
        l.new(q.outputs['Is Camera Ray'], m.inputs[0])
        l.new(b.outputs[0], m.inputs[1])
        l.new(base.outputs[0], m.inputs[2])
        l.new(m.outputs[0], n.get('World Output').inputs[0])
    if halo > 0:
        g = bpy.data.node_groups.new('Halo', 'CompositorNodeTree')
        g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        r, e, o = g.nodes.new('CompositorNodeRLayers'), g.nodes.new('CompositorNodeGlare'), g.nodes.new('NodeGroupOutput')
        e.inputs['Type'].default_value = 'Bloom'
        e.inputs['Threshold'].default_value, e.inputs['Strength'].default_value, e.inputs['Size'].default_value = 1.2, halo, 0.45
        g.links.new(r.outputs['Image'], e.inputs['Image'])
        g.links.new(e.outputs['Image'], o.inputs[0])
        s.compositing_node_group = g
    return s


def projecteur(place, vers, force=400, taille=2.0, couleur=(1, 1, 1), hauteur=None):
    """Un grand panneau de lumière douce, tourné vers un point. Derrière l'objet, il dessine son contour ; long et fin, il fait un beau reflet sur du métal."""
    d = bpy.data.lights.new('Projecteur', 'AREA')
    d.energy, d.color, d.shape, d.size, d.size_y = force, couleur, 'RECTANGLE', taille, hauteur or taille
    o = _f._poser(bpy.data.objects.new('Projecteur', d), place)
    o.rotation_euler = _f._vise(place, vers)
    return o


def soleil(vers=(1, 0.4, -0.5), force=4, couleur=(1, 0.96, 0.9)):
    """Une lumière très lointaine, comme le vrai Soleil. vers : le sens où vont ses rayons."""
    d = bpy.data.lights.new('Soleil', 'SUN')
    d.energy, d.color, d.angle = force, couleur, 0.009
    o = _f._poser(bpy.data.objects.new('Soleil', d), (0, 0, 0))
    o.rotation_euler = Vector(vers).to_track_quat('-Z', 'Y').to_euler()
    return o


def eclairage(centre=(0, 0, 0.7), taille=4.5, force=1.0, contre=(0.75, 0.86, 1), face=(1, 0.93, 0.84)):
    """Trois panneaux autour d'un objet : deux derrière pour le contour, un devant très doux."""
    c, t, e = Vector(centre), taille, force * taille * taille
    return [projecteur(c + Vector((-t * 0.9, t * 0.9, t * 0.8)), c, 42 * e, t * 0.35, contre, t * 1.3),
            projecteur(c + Vector((t * 1.1, t * 0.5, t * 0.5)), c, 30 * e, t * 0.3, contre, t * 1.2),
            projecteur(c + Vector((-t * 0.4, -t * 1.3, t * 0.9)), c, 7 * e, t * 1.2, face)]


# ---------- les matières ----------
def vraie(nom, couleur=(0.5, 0.5, 0.5), metal=0.0, rugueux=0.4, vernis=0.0, verre=0.0, lumiere=0.0, grain=0.0, echelle=40, paillettes=0.0, reflet=0.5):
    """Une matière de cinéma. rugueux : 0 = miroir, 1 = mat. vernis : une couche brillante par-dessus. verre : 1 = transparent. grain : de petites bosses. reflet : 0.5 = normal, 0.1 = un noir qui reste noir sous un projecteur."""
    k = (nom, tuple(round(c, 3) for c in couleur), metal, rugueux, vernis, verre, lumiere, grain, echelle, paillettes, reflet)
    if k in _vraies:
        return _vraies[k]
    m = bpy.data.materials.new(nom)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n.get('Principled BSDF')
    for i, v in (('Base Color', (*couleur, 1)), ('Metallic', metal), ('Roughness', rugueux), ('Coat Weight', vernis), ('Coat Roughness', 0.03), ('Transmission Weight', verre), ('Specular IOR Level', reflet)):
        b.inputs[i].default_value = v
    if lumiere:
        b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (*couleur, 1), lumiere
    if grain or paillettes:
        x, h, c = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump'), n.new('ShaderNodeTexCoord')
        x.inputs['Scale'].default_value, x.inputs['Detail'].default_value = (900 if paillettes else echelle), 3
        h.inputs['Strength'].default_value, h.inputs['Distance'].default_value = (paillettes or grain), 0.002 if paillettes else 0.02
        l.new(c.outputs['Object'], x.inputs['Vector'])
        l.new(x.outputs[0], h.inputs['Height'])
        l.new(h.outputs[0], b.inputs['Normal'])
        b.inputs['Coat Normal'].default_value = (0, 0, 0)
    m.diffuse_color, m.use_raytrace_refraction = (*couleur, 1), verre > 0
    _vraies[k] = m
    return m


def peinture(couleur=(0.01, 0.01, 0.012)):
    """Une peinture de voiture : métallisée, sous un vernis."""
    return vraie('Peinture', couleur, 0.55, 0.32, 1.0, paillettes=0.12)


def chrome(couleur=(0.86, 0.87, 0.89), rugueux=0.09):
    return vraie('Chrome', couleur, 1.0, rugueux)


def caoutchouc():
    return vraie('Caoutchouc', (0.012, 0.012, 0.013), 0, 0.62, grain=0.03, echelle=60, reflet=0.18)


def carbone():
    return vraie('Carbone', (0.012, 0.013, 0.015), 0.35, 0.34, 0.9)


def vitre(teinte=(0.006, 0.008, 0.01)):
    """Une vitre de voiture très sombre : elle reflète, on ne voit pas dedans."""
    return vraie('Vitre', teinte, 0.0, 0.05, 1.0)


def neon(couleur=(1, 0.02, 0.01), force=12):
    """Une matière qui éclaire. Pour la faire clignoter : clignote(objet, t1, t2)."""
    return vraie('Néon', couleur, 0, 0.4, lumiere=force)


def clignote(o, *temps):
    """La lumière d'un objet s'éteint au premier temps, se rallume au deuxième, et ainsi de suite. Marche avec neon() et avec un projecteur."""
    if o.type == 'LIGHT':
        d, quoi, plein = o.data, 'energy', o.data.energy
    else:
        m = o.active_material = o.active_material.copy()
        d = m.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
        quoi, plein = 'default_value', d.default_value
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'CONSTANT'
    for i, t in enumerate((0,) + temps):
        setattr(d, quoi, 0 if i % 2 else plein)
        d.keyframe_insert(data_path=quoi, frame=image(t))


# ---------- l'espace ----------
def ciel_etoile(n=1400, rayon=900, force=2.2):
    """Des étoiles fines, partout autour, de tailles et de teintes différentes."""
    h = _f._hasard
    for k, (part, taille, teinte) in enumerate(((0.72, 0.42, (0.75, 0.82, 1)), (0.2, 0.7, (1, 1, 1)), (0.08, 1.1, (1, 0.86, 0.7)))):
        bm = bmesh.new()
        for _ in range(int(n * part)):
            z, a = h.uniform(-1, 1), h.uniform(0, 2 * math.pi)
            d = Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)) * rayon
            r = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=taille * h.uniform(0.6, 1.3))
            for v in r['verts']:
                v.co += d
        _f._objet('Étoiles %d' % (k + 1), bm, (0, 0, 0), vraie('Étoile %d' % k, teinte, lumiere=force), None, 0, False)


def _noeuds(m):
    n, l = m.node_tree.nodes, m.node_tree.links

    def bruit(vecteur, echelle, detail=8, rugosite=0.6, deforme=0.0):
        x = n.new('ShaderNodeTexNoise')
        x.inputs['Scale'].default_value, x.inputs['Detail'].default_value = echelle, detail
        x.inputs['Roughness'].default_value, x.inputs['Distortion'].default_value = rugosite, deforme
        l.new(vecteur, x.inputs['Vector'])
        return x.outputs[0]

    def rampe(entree, *points):
        r = n.new('ShaderNodeValToRGB')
        e = r.color_ramp.elements
        while len(e) < len(points):
            e.new(0.5)
        for i, (p, c) in enumerate(points):
            e[i].position, e[i].color = p, (*(c if isinstance(c, tuple) else (c, c, c)), 1)
        l.new(entree, r.inputs[0])
        return r.outputs[0]

    def calcul(quoi, a, b):
        x = n.new('ShaderNodeMath')
        x.operation = quoi
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                x.inputs[i].default_value = v
            else:
                l.new(v, x.inputs[i])
        return x.outputs[0]

    def melange(facteur, a, b, mode='MIX'):
        x = n.new('ShaderNodeMix')
        x.data_type, x.blend_type = 'RGBA', mode
        for i, v in ((0, facteur), (6, a), (7, b)):
            if isinstance(v, tuple):
                x.inputs[i].default_value = (*v, 1)
            elif isinstance(v, (int, float)):
                x.inputs[i].default_value = v
            else:
                l.new(v, x.inputs[i])
        return x.outputs[2]
    return n, l, bruit, rampe, calcul, melange


def terre(place=(0, 0, 0), rayon=100, nuages=0.5, tourne=1.5, villes=0.0, graine=3.0, image_sol=None):
    """Une planète comme la Terre : océans, terres, nuages en relief et fine atmosphère bleue. Il lui faut un soleil(). tourne : degrés pendant tout le film.
    nuages : 0 à 1. image_sol : le nom d'une image du dossier de l'utilisateur, déroulée comme une carte du monde (deux fois plus large que haute)."""
    s = bpy.context.scene
    racine = _f._poser(bpy.data.objects.new('Planète', None), place)

    def sphere(nom, r, m):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=192, v_segments=96, radius=r, calc_uvs=True)
        return _f._objet(nom, bm, (0, 0, 0), m, racine, 0, True)

    def base(nom):
        m = bpy.data.materials.new(nom)
        o = _noeuds(m)
        c, v = o[0].new('ShaderNodeTexCoord'), o[0].new('ShaderNodeMapping')
        v.inputs['Scale'].default_value, v.inputs['Location'].default_value = (1 / rayon,) * 3, (graine, graine * 1.7, graine * 0.6)
        o[1].new(c.outputs['Object'], v.inputs['Vector'])
        return m, v.outputs[0], o

    m, p, (n, l, bruit, rampe, calcul, melange) = base('Sol de la planète')
    b = n.get('Principled BSDF')
    relief = bruit(p, 2.1, 15, 0.6, 0.25)
    terres = rampe(relief, (0.5, 0.0), (0.515, 1.0))
    if image_sol:
        t = n.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(_fichier(image_sol, ('.jpg', '.jpeg', '.png', '.tif')))
        t.image.pack()
        c = n.new('ShaderNodeTexCoord')
        l.new(c.outputs['UV'], t.inputs[0])
        l.new(t.outputs[0], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.6
    else:
        fin = rampe(bruit(p, 34, 12, 0.66), (0.3, 0.45), (0.7, 1.35))
        pays = melange(1.0, rampe(bruit(p, 4.2, 13, 0.64), (0.36, (0.025, 0.045, 0.02)), (0.47, (0.075, 0.08, 0.04)), (0.55, (0.24, 0.165, 0.1)), (0.7, (0.38, 0.29, 0.2))), fin, 'MULTIPLY')
        mer = rampe(relief, (0.3, (0.002, 0.009, 0.036)), (0.47, (0.004, 0.02, 0.075)), (0.5, (0.01, 0.055, 0.12)))
        l.new(melange(terres, mer, pays), b.inputs['Base Color'])
        l.new(rampe(terres, (0.0, 0.28), (1.0, 0.9)), b.inputs['Roughness'])
        h = n.new('ShaderNodeBump')
        h.inputs['Strength'].default_value, h.inputs['Distance'].default_value = 0.35, rayon * 0.004
        l.new(calcul('MULTIPLY', bruit(p, 9, 12, 0.7), terres), h.inputs['Height'])
        l.new(h.outputs[0], b.inputs['Normal'])
    b.inputs['Specular IOR Level'].default_value = 0.25
    if villes:
        points = calcul('MULTIPLY', rampe(bruit(p, 90, 4, 0.7), (0.62, 0.0), (0.72, 1.0)), calcul('MULTIPLY', rampe(bruit(p, 5, 6), (0.5, 0.0), (0.62, 1.0)), terres))
        b.inputs['Emission Color'].default_value = (1, 0.55, 0.2, 1)
        l.new(calcul('MULTIPLY', points, villes), b.inputs['Emission Strength'])
    sol = sphere('Sol', rayon, m)

    if nuages > 0:
        m, p, (n, l, bruit, rampe, calcul, melange) = base('Nuages')
        b = n.get('Principled BSDF')
        z = n.new('ShaderNodeMapping')
        z.inputs['Scale'].default_value = (1, 1, 1.35)   # les nuages s'étirent le long des vents
        l.new(p, z.inputs['Vector'])
        bas = 0.66 - 0.3 * min(1, nuages)
        gros, fins, moutons = bruit(z.outputs[0], 3.4, 6, 0.55, 0.6), bruit(z.outputs[0], 17, 12, 0.6, 0.15), bruit(z.outputs[0], 75, 6, 0.6)
        forme = rampe(calcul('ADD', calcul('ADD', calcul('MULTIPLY', gros, 0.56), calcul('MULTIPLY', fins, 0.3)), calcul('MULTIPLY', moutons, 0.14)), (bas, 0.0), (bas + 0.05, 0.42), (bas + 0.15, 1.0))
        l.new(forme, b.inputs['Alpha'])
        b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value, b.inputs['Specular IOR Level'].default_value = (0.92, 0.94, 0.97, 1), 1, 0
        h = n.new('ShaderNodeBump')
        h.inputs['Strength'].default_value, h.inputs['Distance'].default_value = 0.3, rayon * 0.006
        l.new(forme, h.inputs['Height'])
        l.new(h.outputs[0], b.inputs['Normal'])
        m.surface_render_method, m.use_backface_culling = 'BLENDED', True
        voile = sphere('Nuages', rayon * 1.006, m)
        voile.visible_shadow = False
        cle(voile, 'rotation_euler', 0, (0, 0, 0), doux=False)
        cle(voile, 'rotation_euler', s.frame_end / s.render.fps, (0, 0, math.radians(tourne * 1.35)), doux=False)

    # L'atmosphère : une lueur bleue au bord, seulement du côté éclairé.
    m = bpy.data.materials.new('Atmosphère')
    n, l, bruit, rampe, calcul, melange = _noeuds(m)
    b = n.get('Principled BSDF')
    f = n.new('ShaderNodeLayerWeight')
    f.inputs['Blend'].default_value = 0.5
    bord = rampe(f.outputs['Facing'], (0.0, 0.03), (0.6, 0.1), (0.88, 0.42), (0.962, 0.95), (0.99, 0.35), (1.0, 0.0))
    b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value, b.inputs['Specular IOR Level'].default_value = (0.22, 0.5, 1, 1), 1, 0
    l.new(bord, b.inputs['Alpha'])
    m.surface_render_method, m.use_backface_culling = 'BLENDED', True   # sans l'autre côté du ballon, qui se dessinait par-dessus à l'horizon
    air = sphere('Atmosphère', rayon * 1.014, m)
    air.visible_shadow = False
    cle(sol, 'rotation_euler', 0, (0, 0, 0), doux=False)
    cle(sol, 'rotation_euler', s.frame_end / s.render.fps, (0, 0, math.radians(tourne)), doux=False)
    return racine


# ---------- les modèles 3D de l'utilisateur ----------
def _fichier(nom, fins):
    """Un fichier du dossier « Modèles 3D », déjà recopié ici par JARVIS."""
    d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modeles')
    l = sorted(os.listdir(d)) if os.path.isdir(d) else []
    clair = lambda x: unicodedata.normalize('NFC', str(x)).lower()
    p = clair(nom)
    for test in (lambda x: clair(x) == p, lambda x: os.path.splitext(clair(x))[0] == p, lambda x: p in clair(x)):
        for x in l:
            if not test(x):
                continue
            if x.lower().endswith(fins):
                return os.path.join(d, x)
            for ici, _, noms in os.walk(os.path.join(d, x)):   # un dossier téléchargé : la scène et ses images à côté
                for y in sorted(noms):
                    if y.lower().endswith(fins):
                        return os.path.join(ici, y)
    raise FileNotFoundError('« %s » n’est pas dans le dossier « Modèles 3D ». Il y a : %s.' % (nom, ', '.join(l) or 'rien'))


def modele(nom, place=(0, 0, 0), taille=4.5, tourne=0, incline=(0, 0), peint=None, ciel=False):
    """Un modèle 3D posé par l'utilisateur. taille : la longueur de son plus grand côté. tourne : degrés autour de z. incline : degrés autour de x, puis de y.
    peint : une matière pour tout repeindre. ciel=True : prend aussi le ciel d'un fichier .blend. Rend un objet à animer ; il est centré, posé sur place."""
    p = _fichier(nom, ('.blend', '.glb', '.gltf', '.fbx', '.obj', '.stl', '.ply', '.usdz', '.usd', '.usdc'))
    s, fin, avant = bpy.context.scene, os.path.splitext(p)[1].lower(), set(bpy.data.objects)
    temps = s.frame_start, s.frame_end, s.render.fps, s.render.fps_base   # certains fichiers changent la durée du film
    if fin == '.blend':
        with bpy.data.libraries.load(p, link=False) as (de, vers):
            vers.scenes = list(de.scenes)[:1]
        x = vers.scenes[0] if vers.scenes else None
        if x is None:
            raise ValueError('Le modèle « %s » est vide.' % nom)
        for o in list(x.view_layers[0].objects):   # seulement ce que son auteur montre
            if o.name not in s.collection.all_objects:
                s.collection.objects.link(o)
        if ciel and x.world:
            s.world = x.world
        bpy.data.scenes.remove(x)
    elif fin in ('.glb', '.gltf'):
        bpy.ops.import_scene.gltf(filepath=p)
    elif fin == '.fbx':
        bpy.ops.wm.fbx_import(filepath=p)
    elif fin == '.obj':
        bpy.ops.wm.obj_import(filepath=p)
    elif fin == '.stl':
        bpy.ops.wm.stl_import(filepath=p)
    elif fin == '.ply':
        bpy.ops.wm.ply_import(filepath=p)
    else:
        bpy.ops.wm.usd_import(filepath=p, import_cameras=False, import_lights=False)
    s.frame_start, s.frame_end, s.render.fps, s.render.fps_base = temps
    neufs = [o for o in s.collection.all_objects if o not in avant]
    for m in {e.material for o in neufs for e in o.material_slots if e.material and e.material.node_tree}:
        if any(x.type in ('BSDF_REFRACTION', 'BSDF_GLASS') for x in m.node_tree.nodes):
            m.use_raytrace_refraction = True
    for o in [o for o in neufs if o.type in ('CAMERA', 'LIGHT', 'SPEAKER')]:   # la lumière et la caméra du film sont celles du Vidéaste
        neufs.remove(o)
        bpy.data.objects.remove(o)
    bpy.context.view_layer.update()
    corps = [o for o in neufs if o.type in ('MESH', 'CURVE', 'SURFACE', 'FONT') and not o.hide_render]
    coins = [o.matrix_world @ Vector(c) for o in corps for c in o.bound_box]
    if not coins:
        raise ValueError('Le modèle « %s » est vide.' % nom)
    bas, haut = (Vector(f(c[i] for c in coins) for i in range(3)) for f in (min, max))
    k = taille / max(1e-6, *(haut - bas))
    milieu = Vector(((bas.x + haut.x) / 2, (bas.y + haut.y) / 2, bas.z))
    socle, pivot = _f._poser(bpy.data.objects.new('Modèle %s' % os.path.basename(p), None), place), bpy.data.objects.new('Centre', None)
    s.collection.objects.link(pivot)
    pivot.parent = socle
    pivot.matrix_basis = Matrix.Rotation(math.radians(tourne), 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation(-milieu)
    for o in neufs:
        if o.parent is None:
            o.parent = pivot
        if peint and o.type == 'MESH':
            o.data.materials.clear()
            o.data.materials.append(peint)
    socle.rotation_euler = (math.radians(incline[0]), math.radians(incline[1]), 0)
    return socle


# ---------- une voiture de sport, inventée ----------
def _tour(nom, profil, m, parent, place=(0, 0, 0), n=72, ferme=False):
    """Un profil (x, rayon) tourné autour de l'axe X : une jante, un pneu, un disque."""
    bm = bmesh.new()
    v = [[bm.verts.new((x, r * math.cos(a), r * math.sin(a))) for x, r in profil] for a in (2 * math.pi * i / n for i in range(n))]
    k = len(profil)
    for i in range(n):
        for j in range(k if ferme else k - 1):
            bm.faces.new((v[i][j], v[i][(j + 1) % k], v[(i + 1) % n][(j + 1) % k], v[(i + 1) % n][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _f._objet(nom, bm, place, m, parent, 0, True)
    o.modifiers.new('Arêtes', 'EDGE_SPLIT').split_angle = math.radians(38)
    return o


def _barre(nom, a, b, e, m, parent, large=None):
    """Une barre droite de a à b."""
    a, b = Vector(a), Vector(b)
    o = boite(nom, (large or e, e, (b - a).length), (a + b) / 2, m, parent, arrondi=min(e, large or e) * 0.3)
    o.rotation_euler = (b - a).to_track_quat('Z', 'X').to_euler()
    return o


def roue(place=(0, 0, 0), rayon=0.345, largeur=0.27, cote=1, jante=None, etrier=(0.9, 0.62, 0.02), branches=10, parent=None):
    """Une roue de sport complète : pneu, jante à branches croisées, boulons, disque et étrier. cote : 1 ou -1, le côté qu'on voit."""
    racine = _f._poser(bpy.data.objects.new('Roue', None), place, parent)
    tourne = _f._poser(bpy.data.objects.new('Tourne', None), (0, 0, 0), racine)
    r, e, m = rayon, largeur / 2, jante or chrome((0.62, 0.63, 0.65), 0.2)
    lisse, c = chrome(), cote
    _tour('Pneu', [(-e, r * .74), (-e * 1.04, r * .86), (-e * .9, r * .965), (-e * .62, r), (0, r * 1.004), (e * .62, r), (e * .9, r * .965), (e * 1.04, r * .86), (e, r * .74)], caoutchouc(), tourne)
    _tour('Bord', [(c * e * .72, r * .665), (c * e * .97, r * .69), (c * e * 1.05, r * .735), (c * e * 1.05, r * .765), (c * e * .9, r * .76)], lisse, tourne)
    _tour('Fût', [(c * e * .74, r * .67), (c * e * .3, r * .6), (-c * e * .9, r * .64)], m, tourne)
    bm_x, dehors, dedans = c * e * .62, r * .655, r * .17
    for i in range(branches):
        a = 2 * math.pi * i / branches
        for s in (-1, 1):
            b = a + s * 2 * math.pi / branches * 0.92
            _barre('Branche', (bm_x * 1.06, dedans * math.cos(a), dedans * math.sin(a)), (bm_x * .98, dehors * math.cos(b), dehors * math.sin(b)), r * .03, m, tourne, r * .045)
    for i in range(branches * 2):
        a = 2 * math.pi * (i + .5) / (branches * 2)
        _tour('Boulon', [(0, 0), (c * .006, r * .013), (c * .012, r * .012), (c * .014, 0)], lisse, tourne, (c * e * .84, r * .685 * math.cos(a), r * .685 * math.sin(a)), n=6)
    _tour('Moyeu', [(bm_x * .5, r * .21), (bm_x * 1.05, r * .2), (bm_x * 1.2, r * .13), (bm_x * 1.24, r * .12), (bm_x * 1.24, 0)], m, tourne)
    _tour('Écrou', [(bm_x * 1.2, r * .085), (bm_x * 1.42, r * .075), (bm_x * 1.42, 0)], vraie('Écrou', (0.6, 0.02, 0.015), 1, 0.25), tourne, n=6)
    _tour('Disque', [(-c * e * .12, r * .2), (-c * e * .12, r * .55), (-c * e * .24, r * .55), (-c * e * .24, r * .2)], chrome((0.4, 0.4, 0.42), 0.3), racine)
    boite('Étrier', (e * .42, r * .2, r * .42), (-c * e * .16, r * .43, 0), vraie('Étrier', etrier, 0.2, 0.3, 0.8), racine, arrondi=.02)
    racine['tourne'] = tourne.name
    return racine


# La carrosserie : une tranche par ligne. y, demi-largeur, bas, hauteur de l'épaule, hauteur au centre, largeur du plat du dessus.
_TRANCHES = [(-2.27, .60, .26, .43, .45, .40), (-2.21, .80, .17, .50, .53, .52), (-2.02, .905, .13, .61, .61, .60), (-1.72, .945, .13, .735, .675, .60), (-1.32, .965, .14, .81, .735, .60),
             (-.92, .945, .14, .80, .80, .62), (-.45, .915, .14, .80, .84, .68), (.1, .915, .14, .81, .85, .70), (.6, .94, .14, .835, .87, .70), (1.0, .985, .15, .885, .90, .68),
             (1.36, 1.005, .16, .915, .92, .66), (1.75, .985, .20, .905, .915, .66), (2.05, .94, .27, .86, .875, .64), (2.2, .87, .34, .78, .80, .58), (2.26, .72, .42, .68, .70, .48)]
# L'habitacle : y, demi-largeur en bas, hauteur du bas, demi-largeur en haut, hauteur du haut.
_TOIT = [(-1.02, .60, .73, .55, .765), (-.80, .70, .76, .60, .90), (-.38, .775, .78, .585, 1.16), (0, .79, .79, .57, 1.265), (.35, .79, .80, .56, 1.27), (.8, .77, .83, .53, 1.205), (1.25, .72, .86, .49, 1.08), (1.65, .62, .88, .43, .955), (1.9, .5, .87, .36, .885)]


def _coque(nom, anneaux, m, parent, niveaux=2):
    """Une peau tendue entre des tranches fermées, puis lissée."""
    bm = bmesh.new()
    v = [[bm.verts.new(p) for p in a] for a in anneaux]
    k = len(anneaux[0])
    for a, b in zip(v, v[1:]):
        for j in range(k):
            bm.faces.new((a[j], a[(j + 1) % k], b[(j + 1) % k], b[j]))
    for bout in (v[0], v[-1]):
        c = bm.verts.new(sum((x.co for x in bout), Vector()) / k)
        for j in range(k):
            bm.faces.new((bout[j], bout[(j + 1) % k], c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _f._objet(nom, bm, (0, 0, 0), m, parent, 0, True)
    d = o.modifiers.new('Lisse', 'SUBSURF')
    d.levels = d.render_levels = niveaux
    return o


def voiture(place=(0, 0, 0), couleur=(0.006, 0.006, 0.008), jante=None, phares=22, feux=14, aileron=True, etrier=(0.9, 0.62, 0.02), regard=0, plaque='JARVIS'):
    """Une voiture de sport inventée, 4,5 m de long, l'avant vers -Y. Rend un objet : .location et .rotation_euler s'animent avec cle(). regard : degrés autour de z.
    Ses morceaux : piece(v, 'Feu arrière'), piece(v, 'Phare')… et roule(v, t1, t2) fait tourner les roues."""
    racine = _f._poser(bpy.data.objects.new('Voiture', None), place)
    racine.rotation_euler = (0, 0, math.radians(regard))
    corps, noir, verre, fibre = peinture(couleur), vraie('Noir', (0.004, 0.004, 0.005), 0, 0.5, reflet=0.1), vitre(), carbone()

    def tranche(y, w, b, e, t, p):
        d = [(0, b), (w * .55, b), (w * .88, b + .01), (w * .985, b + .1), (w, (b + e) * .5), (w * .985, e - .13), (w * .94, e - .02), (w * .80, e + .012), (w * p, t + .012), (w * p * .5, t + .02)]
        return [(x, y, z) for x, z in d] + [(0, y, t + .024)] + [(-x, y, z) for x, z in reversed(d[1:])]

    def dessus(y, w, b, x, h):
        d = [(0, b - .12), (w * .98, b - .12), (w, b), (w * .5 + x * .5 + .02, b * .45 + h * .55), (x, h - .035), (x * .8, h - .004), (x * .4, h + .012)]
        return [(a, y, z) for a, z in d] + [(0, y, h + .016)] + [(-a, y, z) for a, z in reversed(d[1:])]
    coque = _coque('Carrosserie', [tranche(*t) for t in _TRANCHES], corps, racine)
    toit = _coque('Habitacle', [dessus(*t) for t in _TOIT], verre, racine)
    # Le toit et ses montants sont peints ; le reste est en verre.
    toit.data.materials.append(corps)
    k = 14
    for f in toit.data.polygons:
        i, j = divmod(f.index, k)
        if i < len(_TOIT) - 1 and (2 <= i <= 4 and 4 <= j <= 9 or i in (5, 6, 7) and j in (3, 4, 9, 10) or i in (0, 1) and j in (3, 10)):
            f.material_index = 1

    coque.data.materials.append(noir)

    def creuse(bm, ou, rentre=0):   # un trou dans la carrosserie, noir au fond
        trou = _f._objet('Trou', bm, ou, noir, racine, 0, False)
        trou.hide_render = True
        trou.display_type = 'WIRE'
        if rentre:
            a = trou.modifiers.new('Arrondi', 'BEVEL')
            a.width, a.segments = rentre, 4
        b = coque.modifiers.new('Trou', 'BOOLEAN')
        b.operation, b.object, b.solver, b.material_mode = 'DIFFERENCE', trou, 'MANIFOLD', 'TRANSFER'

    def bloc(l, p, h):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, verts=bm.verts, vec=(l, p, h))
        return bm
    essieux, ex, r = ((-1.32, .345), (1.36, .36)), .80, 0
    for y, r in essieux:   # les passages de roue
        for c in (-1, 1):
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=r * 1.11, radius2=r * 1.11, depth=.62)
            bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
            creuse(bm, (c * .93, y, r))
    creuse(bloc(.62, .34, .085), (0, -2.22, .265), .03)   # les prises d'air : devant, puis derrière les portes
    for c in (-1, 1):
        creuse(bloc(.30, .40, .115), (c * .58, -2.16, .285), .035)
        creuse(bloc(.12, .20, .15), (c * .965, .80, .64), .04)
    for n, (y, r) in enumerate(essieux):
        for c in (-1, 1):
            w = roue((c * (ex if n == 0 else ex + .015), y, r), r, .25 if n == 0 else .31, c, jante, etrier, parent=racine)
            w.name = 'Roue %s %s' % ('avant' if n == 0 else 'arrière', 'droite' if c < 0 else 'gauche')

    # Le bas : lame, jupes, diffuseur.
    boite('Lame', (1.46, .36, .02), (0, -1.99, .15), fibre, racine, arrondi=.01)
    for c in (-1, 1):
        boite('Jupe', (.10, 1.98, .07), (c * .845, .03, .165), fibre, racine, arrondi=.02)
        for z in (.255, .285, .315):
            boite('Lamelle', (.32, .02, .008), (c * .58, -2.05, z), chrome((.3, .3, .32), .3), racine, arrondi=.003)
        cylindre('Pot', .055, .16, (c * .16, 2.2, .36), chrome((.5, .5, .52), .18), racine, arrondi=.008).rotation_euler = (math.pi / 2, 0, 0)
        cylindre('Fond du pot', .045, .162, (c * .16, 2.203, .36), noir, racine, arrondi=0).rotation_euler = (math.pi / 2, 0, 0)
        # Le rétroviseur, sur un bras fin.
        _barre('Bras', (c * .74, -.60, .85), (c * .92, -.63, .915), .02, noir, racine, .05)
        x = boule('Rétroviseur', .1, (c * .98, -.63, .945), corps, racine)
        x.scale = (1.0, .6, .62)
        # Le phare : une bulle de verre sombre, quatre traits de lumière.
        o = boule('Bulle', .17, (c * .69, -1.93, .60), verre, racine)
        o.scale, o.rotation_euler = (.82, 1.15, .52), (math.radians(28), 0, c * math.radians(14))
        for i in range(4):
            a, b = divmod(i, 2)
            q = boite('Phare', (.085, .012, .014), (c * (.645 + a * .098), -2.078 + a * .028, .565 + b * .052), neon((.82, .92, 1), phares), racine, arrondi=.004)
            q.rotation_euler = (math.radians(-32), 0, c * math.radians(16))
    for z in (.245, .265, .285):
        boite('Lamelle', (.62, .015, .006), (0, -2.12, z), chrome((.3, .3, .32), .3), racine, arrondi=.002)
    boite('Diffuseur', (1.25, .42, .03), (0, 2.08, .25), fibre, racine, arrondi=.01).rotation_euler = (math.radians(14), 0, 0)
    for x in (-.5, -.3, .3, .5):
        boite('Aileron du bas', (.014, .36, .13), (x, 2.12, .25), fibre, racine, arrondi=.004)
    # L'arrière : un trait de lumière d'un bord à l'autre, une bande noire et la plaque.
    boite('Bande', (1.42, .05, .085), (0, 2.225, .715), noir, racine, arrondi=.02)
    feu = boite('Feu arrière', (1.40, .02, .017), (0, 2.258, .725), neon((1, .012, .006), feux), racine, arrondi=.005)
    for c in (-1, 1):
        boite('Feu arrière', (.05, .24, .017), (c * .80, 2.12, .73), neon((1, .012, .006), feux), racine, arrondi=.005).rotation_euler = (0, 0, c * math.radians(27))
        boite('Feu arrière', (.16, .015, .01), (c * .62, 2.262, .655), neon((1, .012, .006), feux * .7), racine, arrondi=.003)
    boite('Plaque', (.5, .012, .105), (0, 2.262, .53), vraie('Plaque', (.02, .02, .022), 0, .4), racine, arrondi=.006)
    if plaque:
        t = bpy.data.curves.new('Texte de la plaque', 'FONT')
        t.body, t.align_x, t.align_y, t.size, t.extrude = str(plaque)[:9], 'CENTER', 'CENTER', .085, .002
        t.materials.append(vraie('Lettres', (.8, .82, .85), .6, .3))
        o = _f._poser(bpy.data.objects.new('Lettres', t), (0, 2.271, .53), racine)
        o.rotation_euler = (math.pi / 2, 0, math.pi)
    if aileron:
        a = bmesh.new()   # un vrai profil d'aile
        profil = [(-.17, 0), (-.13, .022), (-.03, .034), (.08, .024), (.17, .004), (.08, .006), (-.03, .004), (-.12, -.008)]
        cotes = [[a.verts.new((x, y, z)) for y, z in profil] for x in (-.93, -.45, .45, .93)]
        for p, q in zip(cotes, cotes[1:]):
            for j in range(8):
                a.faces.new((p[j], p[(j + 1) % 8], q[(j + 1) % 8], q[j]))
        a.faces.new(cotes[0])
        a.faces.new(cotes[-1])
        bmesh.ops.recalc_face_normals(a, faces=a.faces)
        o = _f._objet('Aile', a, (0, 2.06, 1.30), fibre, racine, 0, True)
        o.modifiers.new('Arêtes', 'EDGE_SPLIT').split_angle = math.radians(40)
        o.rotation_euler = (math.radians(6), 0, 0)
        for c in (-1, 1):
            boite('Dérive', (.012, .32, .10), (c * .935, 2.07, 1.29), noir, racine, arrondi=.02)
            for p, q in (((c * .42, 1.72, .90), (c * .42, 1.80, 1.22)), ((c * .42, 1.80, 1.21), (c * .42, 1.93, 1.375)), ((c * .42, 1.92, 1.372), (c * .42, 2.07, 1.33))):
                _barre('Support', p, q, .05, fibre, racine, .016)
    _joints(racine, coque, noir)
    return racine


def _joints(racine, coque, m):
    """Les fentes des portes et du capot, posées sur la vraie carrosserie."""
    bpy.context.view_layer.update()
    g = bpy.context.evaluated_depsgraph_get()
    x = coque.evaluated_get(g)
    me = x.to_mesh()
    peau = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    x.to_mesh_clear()
    traits = []
    for c in (-1, 1):
        porte = [(-.62, .80), (-.70, .62), (-.72, .40), (-.66, .24), (-.2, .215), (.35, .22), (.56, .34), (.66, .55), (.68, .74), (.66, .825)]
        traits.append([(Vector((c * 2, y, z)), Vector((-c, 0, 0))) for y, z in porte])
        traits.append([(Vector((c * w, y, 2)), Vector((0, 0, -1))) for y, w in ((-2.0, .42), (-1.8, .50), (-1.5, .545), (-1.2, .565), (-1.05, .57))])
        traits.append([(Vector((c * w, y, 2)), Vector((0, 0, -1))) for y, w in ((1.72, .60), (1.9, .60), (2.05, .56), (2.14, .50))])
    traits.append([(Vector((w, -2.04 - .05 * (1 - (w / .42) ** 2), 2)), Vector((0, 0, -1))) for w in (-.42, -.28, -.14, 0, .14, .28, .42)])
    for t in traits:
        points = [h[0] + h[1] * .0005 for h in (peau.ray_cast(a, d) for a, d in t) if h[0]]
        if len(points) < 3:
            continue
        k = bpy.data.curves.new('Joint', 'CURVE')
        k.dimensions, k.bevel_depth, k.resolution_u = '3D', .0045, 6
        s = k.splines.new('NURBS')
        s.points.add(len(points) - 1)
        for p, q in zip(s.points, points):
            p.co = (*q, 1)
        s.use_endpoint_u, s.order_u = True, 3
        k.materials.append(m)
        o = _f._poser(bpy.data.objects.new('Joint', k), (0, 0, 0), racine)
        o.modifiers.new('Colle', 'SHRINKWRAP').target = coque


def piece(o, nom):
    """Les morceaux d'un objet dont le nom commence ainsi : for f in piece(v, 'Feu arrière'): clignote(f, 1, 1.2)."""
    return [x for x in o.children_recursive if x.name.startswith(nom)]


def roule(v, t1, t2, tours=8):
    """Les roues d'une voiture() tournent de t1 à t2."""
    for r in piece(v, 'Roue'):
        o = bpy.data.objects.get(r.get('tourne', ''))
        if o:
            cle(o, 'rotation_euler', t1, (0, 0, 0), doux=False)
            cle(o, 'rotation_euler', t2, (2 * math.pi * tours, 0, 0), doux=False)


# ---------- les caméras ----------
def camera(t1, t2, depuis, vers, depuis2=None, vers2=None, focale=50, net=None, ouverture=2.8, vivante=0.004, secoue=0.0):
    """Un plan de cinéma : comme plan(), avec un vrai flou de profondeur. net : le point qui reste net (par défaut, là où elle regarde).
    ouverture : 1.4 = fond très flou, 11 = tout est net. vivante : un tout petit flottement, comme tenue à la main."""
    o = _f.plan(t1, t2, depuis, vers, depuis2, vers2, focale, secoue)
    d = o.data
    d.clip_start, d.clip_end = 0.02, 3000
    p = _f._poser(bpy.data.objects.new('Net %g s' % t1, None), net or vers)
    if not net and vers2:
        cle(p, 'location', t1, vers)
        cle(p, 'location', t2, vers2)
    d.dof.use_dof, d.dof.focus_object, d.dof.aperture_fstop = True, p, ouverture
    if vivante:
        for axe in range(3):
            c = next((c for c in _courbes(o) if c.data_path == 'location' and c.array_index == axe), None)
            if c:
                b = c.modifiers.new('NOISE')
                b.scale, b.strength, b.phase = 38 + 9 * axe, vivante * max(0.4, (Vector(depuis) - Vector(vers)).length), 13.7 * axe + t1 * 5
    return o


def _courbes(o):
    a = o.animation_data and o.animation_data.action
    return [c for l in a.layers for s in l.strips for b in s.channelbags for c in b.fcurves] if a else []


def orbite(t1, t2, centre, rayon, angle1, angle2, hauteur=1.2, hauteur2=None, focale=50, ouverture=2.8, vers2=None):
    """La caméra tourne autour d'un point. angle : 0 = devant (en -Y), 90 = du côté +X, 180 = derrière."""
    s, c = bpy.context.scene, Vector(centre)
    d = bpy.data.cameras.new('Orbite %g s' % t1)
    d.lens, d.clip_start, d.clip_end = focale, 0.02, 3000
    o = _f._poser(bpy.data.objects.new(d.name, d))
    n, avant = max(2, int((t2 - t1) * 6)), None
    for i in range(n + 1):
        k = i / n
        a, h = math.radians(angle1 + (angle2 - angle1) * k), hauteur + ((hauteur if hauteur2 is None else hauteur2) - hauteur) * k
        p, v = c + Vector((math.sin(a) * rayon, -math.cos(a) * rayon, h - c.z)), c.lerp(Vector(vers2 or centre), k)
        r = _f._vise(p, v)
        if avant:
            r.make_compatible(avant)
        avant = r.copy()
        cle(o, 'location', t1 + (t2 - t1) * k, p, doux=False)
        cle(o, 'rotation_euler', t1 + (t2 - t1) * k, r, doux=False)
    p = _f._poser(bpy.data.objects.new('Net %g s' % t1, None), centre)
    d.dof.use_dof, d.dof.focus_object, d.dof.aperture_fstop = True, p, ouverture
    m = s.timeline_markers.new(d.name, frame=image(t1))
    m.camera = o
    if s.camera is None or image(t1) <= 1:
        s.camera = o
    return o


def flotte(o, t1, t2, hauteur=0.05, angle=1.5, tour=5.0):
    """L'objet flotte doucement, comme dans l'espace. À appeler après l'avoir placé."""
    p, r = o.location.copy(), o.rotation_euler.copy()
    n = max(2, int((t2 - t1) * 2))
    for i in range(n + 1):
        t = t1 + (t2 - t1) * i / n
        a = 2 * math.pi * (t - t1) / tour
        cle(o, 'location', t, p + Vector((0, 0, math.sin(a) * hauteur)))
        cle(o, 'rotation_euler', t, (r.x + math.radians(angle) * math.sin(a * .7), r.y + math.radians(angle) * math.sin(a * .9 + 1), r.z))
