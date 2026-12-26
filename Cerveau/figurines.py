# -*- coding: utf-8 -*-
"""La boîte à outils des Vidéastes de JARVIS : des figurines, des décors et des caméras pour Blender 5, tout en formes simples.
Les temps sont en secondes, les couleurs en (rouge, vert, bleu) de 0 à 1, les places en (x, y, z) avec z vers le haut.
Une figurine mesure 1,8 de haut et regarde vers -Y (vers une caméra placée en y négatif)."""
import math, random
import bpy, bmesh
from mathutils import Vector

IPS = 24
_hasard = random.Random(7)
_matieres = {}


def image(t):
    """Le numéro d'image d'un temps en secondes."""
    return 1 + int(round(t * IPS))


def cle(o, quoi, t, valeur=None, doux=True):
    """Pose une image clé : cle(objet, 'location', 2.5, (0, 0, 1)). doux=False : vitesse constante."""
    if valeur is not None:
        setattr(o, quoi, valeur)
    p = bpy.context.preferences.edit
    p.keyframe_new_interpolation_type = 'BEZIER' if doux else 'LINEAR'
    o.keyframe_insert(data_path=quoi, frame=image(t))


def scene(duree, ciel=(0.45, 0.68, 0.95), sol=(0.33, 0.55, 0.28), soleil=3.0, ips=24, clarte=0.7):
    """À appeler en premier : vide tout, règle la durée, le ciel, le sol et le soleil. sol=None : pas de sol. soleil=0 : la nuit ou l'espace."""
    global IPS
    IPS = ips
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _matieres.clear()
    s = bpy.context.scene
    s.render.fps = ips
    s.frame_start, s.frame_end = 1, max(2, int(round(duree * ips)))
    w = bpy.data.worlds.new('Ciel')
    s.world = w
    w.use_nodes = True
    fond = w.node_tree.nodes.get('Background')
    fond.inputs[0].default_value = (*ciel, 1)
    fond.inputs[1].default_value = clarte
    if sol:
        boite('Sol', (200, 200, 1), (0, 0, -0.5), sol, arrondi=0)
    s.view_settings.view_transform = 'Standard'   # des couleurs franches de jouet
    if soleil:
        l = bpy.data.lights.new('Soleil', 'SUN')
        l.energy, l.angle, l.color = soleil, 0.06, (1, 0.95, 0.86)
        o = _poser(bpy.data.objects.new('Soleil', l), (0, 0, 20))
        o.rotation_euler = (math.radians(48), math.radians(12), math.radians(28))
    return s


def matiere(couleur, lumiere=0.0, metal=0.0, brillant=0.35):
    """Une matière en plastique. lumiere > 0 : elle éclaire (laser, fenêtre, lave)."""
    k = (tuple(round(c, 3) for c in couleur), lumiere, metal, brillant)
    m = _matieres.get(k)
    if m:
        return m
    m = bpy.data.materials.new('Matière %d' % (len(_matieres) + 1))
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*(c * (0.15 if lumiere else 1) for c in couleur), 1)   # une lumière garde sa couleur, sans virer au blanc
    b.inputs['Roughness'].default_value = 1 - max(0, min(1, brillant)) * 0.9
    b.inputs['Metallic'].default_value = metal
    if lumiere:
        b.inputs['Emission Color'].default_value = (*couleur, 1)
        b.inputs['Emission Strength'].default_value = lumiere
    m.diffuse_color = (*couleur, 1)
    _matieres[k] = m
    return m


def _poser(o, place=(0, 0, 0), parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent:
        o.parent = parent
    o.location = place
    return o


def _objet(nom, bm, place, couleur, parent, arrondi, lisse, **mat):
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(couleur if isinstance(couleur, bpy.types.Material) else matiere(couleur, **mat))
    if lisse:
        me.shade_smooth()
    o = _poser(bpy.data.objects.new(nom, me), place, parent)
    if arrondi:
        b = o.modifiers.new('Arrondi', 'BEVEL')
        b.width, b.segments, b.limit_method = arrondi, 3, 'ANGLE'
        me.shade_smooth()
        b.harden_normals = True
    return o


def boite(nom, taille, place=(0, 0, 0), couleur=(0.7, 0.7, 0.7), parent=None, arrondi=0.03, pivot='centre', haut=1.0, **mat):
    """Une boîte aux bords arrondis. pivot='haut' ou 'bas' : le point autour duquel elle tourne. haut : largeur du dessus (0.8 = plus étroit)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    dz = {'haut': -0.5, 'bas': 0.5}.get(pivot, 0)
    for v in bm.verts:
        r = haut if v.co.z > 0 else 1
        v.co = Vector((v.co.x * taille[0] * r, v.co.y * taille[1] * r, (v.co.z + dz) * taille[2]))
    return _objet(nom, bm, place, couleur, parent, min(arrondi, min(taille) * 0.45), False, **mat)


def cylindre(nom, rayon, hauteur, place=(0, 0, 0), couleur=(0.7, 0.7, 0.7), parent=None, arrondi=0.02, rayon2=None, pivot='centre', **mat):
    """Un cylindre debout, ou un cône avec rayon2 (le rayon du dessus)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=rayon, radius2=rayon if rayon2 is None else rayon2, depth=hauteur)
    dz = {'haut': -hauteur / 2, 'bas': hauteur / 2}.get(pivot, 0)
    for v in bm.verts:
        v.co.z += dz
    return _objet(nom, bm, place, couleur, parent, arrondi, True, **mat)


def boule(nom, rayon, place=(0, 0, 0), couleur=(0.7, 0.7, 0.7), parent=None, aplatie=1.0, **mat):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=rayon)
    for v in bm.verts:
        v.co.z *= aplatie
    return _objet(nom, bm, place, couleur, parent, 0, True, **mat)


def anneau(nom, rayon, epaisseur, place=(0, 0, 0), couleur=(0.7, 0.7, 0.7), parent=None, **mat):
    """Un anneau debout, face à la caméra."""
    bm = bmesh.new()
    n, k = 48, 12
    v = [[bm.verts.new(((rayon + epaisseur * math.cos(b)) * math.cos(a), epaisseur * math.sin(b), (rayon + epaisseur * math.cos(b)) * math.sin(a)))
          for b in (2 * math.pi * j / k for j in range(k))] for a in (2 * math.pi * i / n for i in range(n))]
    for i in range(n):
        for j in range(k):
            bm.faces.new((v[i][j], v[(i + 1) % n][j], v[(i + 1) % n][(j + 1) % k], v[i][(j + 1) % k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _objet(nom, bm, place, couleur, parent, 0, True, **mat)


def visible(o, t1, t2=None):
    """L'objet (et ce qu'il porte) n'apparaît que de t1 à t2."""
    for x in [o] + list(o.children_recursive):
        for t, v in ((0, t1 <= 0), (t1, True)) + (((t2, False),) if t2 is not None else ()):
            x.hide_render = not v
            x.keyframe_insert(data_path='hide_render', frame=image(t))


# ---------- les personnages ----------
class Figurine:
    """Un personnage. Exemple : heros = Figurine('Nova', (0, 0, 0), haut=(0.1, 0.2, 0.7), cape=(0.8, 0.1, 0.1))
    cheveux : 'courts', 'longs', 'pointes' ou None. chapeau : 'casque', 'capuche', 'couronne' ou None. objet : 'epee', 'baton', 'bouclier' ou None.
    regard : 0 = vers la caméra (-Y), 90 = vers +X, -90 = vers -X, 180 = de dos."""

    def __init__(self, nom, place=(0, 0, 0), haut=(0.15, 0.3, 0.7), bas=(0.12, 0.13, 0.2), peau=(0.93, 0.72, 0.52), cheveux='courts', couleur_cheveux=(0.12, 0.07, 0.04),
                 cape=None, chapeau=None, couleur_chapeau=(0.35, 0.37, 0.42), objet=None, couleur_objet=(0.75, 0.78, 0.85), regard=0, taille=1.0, sourcils=False, yeux=(0.02, 0.02, 0.02), yeux_brillants=0.0):
        self.nom, self.regard_ = nom, regard
        r = self.racine = _poser(bpy.data.objects.new(nom, None), place)
        r.empty_display_size = 0.2
        r.scale = (taille,) * 3
        r.rotation_euler = (0, 0, math.radians(regard))
        self.corps = c = _poser(bpy.data.objects.new(nom + ' corps', None), (0, 0, 0.62), r)
        p = lambda n, *a, **k: boite(nom + ' ' + n, *a, **k)
        p('bassin', (0.56, 0.3, 0.16), (0, 0, 0.06), bas, c)
        p('torse', (0.62, 0.34, 0.6), (0, 0, 0.14), haut, c, pivot='bas', haut=0.84, arrondi=0.05)
        p('ceinture', (0.6, 0.36, 0.06), (0, 0, 0.16), tuple(x * 0.4 for x in haut), c, arrondi=0.01)
        self.jambes, self.bras, self.mains = [], [], []
        for s in (-1, 1):
            j = p('jambe', (0.25, 0.28, 0.46), (s * 0.145, 0, 0.0), bas, c, pivot='haut', arrondi=0.04)
            p('pied', (0.26, 0.4, 0.16), (0, -0.06, -0.54), tuple(x * 0.6 for x in bas), j, arrondi=0.04)
            self.jambes.append(j)
            boule(nom + ' épaule', 0.125, (s * 0.31, 0, 0.62), haut, c)
            b = p('bras', (0.17, 0.2, 0.46), (s * 0.35, 0, 0.66), haut, c, pivot='haut', arrondi=0.06)
            b.rotation_euler = (0, s * -0.16, 0)
            m = boule(nom + ' main', 0.105, (0, 0, -0.5), peau, b)
            self.bras.append(b)
            self.mains.append(m)
        self.tete = t = _poser(bpy.data.objects.new(nom + ' tête', None), (0, 0, 0.76), c)
        cylindre(nom + ' cou', 0.11, 0.1, (0, 0, 0.02), peau, t)
        cylindre(nom + ' visage', 0.25, 0.4, (0, 0, 0.25), peau, t, arrondi=0.07)
        for s in (-1, 1):
            boule(nom + ' œil', 0.036, (s * 0.09, -0.238, 0.29), yeux, t, brillant=0.9, lumiere=yeux_brillants)
            if sourcils:
                q = p('sourcil', (0.1, 0.03, 0.025), (s * 0.09, -0.245, 0.365), couleur_cheveux, t, arrondi=0.005)
                q.rotation_euler = (0, s * 0.35, 0)
        self.bouche = p('bouche', (0.12, 0.02, 0.022), (0, -0.25, 0.17), (0.25, 0.06, 0.06), t, arrondi=0.005)
        if cheveux and chapeau not in ('casque', 'capuche'):
            boule(nom + ' cheveux', 0.29, (0, 0.05, 0.385), couleur_cheveux, t, aplatie=0.6)
            if cheveux == 'longs':
                p('mèches', (0.48, 0.16, 0.5), (0, 0.18, 0.18), couleur_cheveux, t, arrondi=0.07)
            if cheveux == 'pointes':
                for i in range(7):
                    a = -1.1 + i * 0.37
                    k = cylindre(nom + ' pointe', 0.075, 0.24, (math.sin(a) * 0.2, 0.02, 0.4 + math.cos(a) * 0.14), couleur_cheveux, t, rayon2=0.005, arrondi=0)
                    k.rotation_euler = (0, a, 0)
        if chapeau == 'casque':
            boule(nom + ' casque', 0.3, (0, 0.02, 0.33), couleur_chapeau, t, aplatie=0.85, metal=0.6, brillant=0.7)
            p('visière', (0.4, 0.05, 0.1), (0, -0.27, 0.29), (0.05, 0.05, 0.07), t, arrondi=0.02, brillant=0.95)
        if chapeau == 'capuche':
            boule(nom + ' capuche', 0.345, (0, 0.14, 0.3), couleur_chapeau, t)
        if chapeau == 'couronne':
            cylindre(nom + ' couronne', 0.24, 0.1, (0, 0, 0.5), couleur_chapeau, t, metal=0.8, brillant=0.8)
            for i in range(6):
                a = i * math.pi / 3
                cylindre(nom + ' pointe', 0.05, 0.13, (math.cos(a) * 0.2, math.sin(a) * 0.2, 0.6), couleur_chapeau, t, rayon2=0.0, arrondi=0, metal=0.8, brillant=0.8)
        self.cape = None
        if cape:
            self.cape = p('cape', (0.72, 0.04, 1.02), (0, 0.2, 0.72), cape, c, pivot='haut', haut=0.72, arrondi=0.015)
            self.cape.rotation_euler = (0.14, 0, 0)
        self.objet = None
        if objet:
            m = self.mains[1]
            self.objet = o = _poser(bpy.data.objects.new(nom + ' objet', None), (0, -0.05, 0), m)
            if objet == 'epee':
                p('lame', (0.07, 0.022, 0.8), (0, 0, 0.14), couleur_objet, o, pivot='bas', arrondi=0.008, metal=0.9, brillant=0.9)
                p('garde', (0.26, 0.05, 0.05), (0, 0, 0.12), (0.5, 0.35, 0.1), o, arrondi=0.01)
                o.rotation_euler = (math.radians(75), 0, 0)
            elif objet == 'baton':
                cylindre(nom + ' bâton', 0.035, 1.5, (0, 0, 0.15), (0.3, 0.18, 0.08), o)
                boule(nom + ' pierre', 0.1, (0, 0, 0.95), couleur_objet, o, lumiere=2)
            elif objet == 'bouclier':
                k = cylindre(nom + ' bouclier', 0.36, 0.05, (0.1, -0.06, 0.05), couleur_objet, o, metal=0.5)
                k.rotation_euler = (math.radians(90), 0, 0)
        self._x, self._y, self._z = place

    # --- les gestes. t1 et t2 : début et fin, en secondes.
    def _bras(self, s, t, avant=0.0, cote=0.16):
        cle(self.bras[s], 'rotation_euler', t, (-avant, (1 if s else -1) * -cote, 0))

    def tourne(self, t1, t2, regard):
        """Se tourne vers un angle (voir regard), par le chemin le plus court."""
        cle(self.racine, 'rotation_euler', t1, (0, 0, math.radians(self.regard_)))
        self.regard_ += (regard - self.regard_ + 180) % 360 - 180
        cle(self.racine, 'rotation_euler', t2, (0, 0, math.radians(self.regard_)))

    def marche(self, t1, t2, vers, course=False):
        """Marche tout droit jusqu'à vers=(x, y), en se tournant dans le bon sens."""
        dx, dy = vers[0] - self._x, vers[1] - self._y
        if abs(dx) + abs(dy) > 0.01:
            self.tourne(max(0, t1 - 0.25), t1 + 0.05, math.degrees(math.atan2(dx, -dy)))
        cle(self.racine, 'location', t1, (self._x, self._y, self._z), doux=False)
        self._x, self._y = vers[0], vers[1]
        cle(self.racine, 'location', t2, (self._x, self._y, self._z), doux=False)
        pas, a = (0.2, 0.95) if course else (0.32, 0.55)
        n = max(2, int(round((t2 - t1) / pas)))
        for i in range(n + 1):
            t = t1 + (t2 - t1) * i / n
            k = 0 if i in (0, n) else (a if i % 2 else -a)
            cle(self.jambes[0], 'rotation_euler', t, (k, 0, 0))
            cle(self.jambes[1], 'rotation_euler', t, (-k, 0, 0))
            self._bras(0, t, -k * 0.8)
            self._bras(1, t, k * 0.8)
            if i < n:
                cle(self.corps, 'location', t, (0, 0, 0.62 - abs(k) * 0.05))
                cle(self.corps, 'location', t + (t2 - t1) / n / 2, (0, 0, 0.64))
        cle(self.corps, 'location', t2, (0, 0, 0.62))
        if self.cape:
            v = 0.75 if course else 0.4
            for t, x in ((t1, 0.14), (t1 + 0.3, v), (t2 - 0.05, v), (t2 + 0.35, 0.14)):
                cle(self.cape, 'rotation_euler', t, (x, 0, 0))

    def saute(self, t1, t2, vers=None, hauteur=1.2):
        """Saute, sur place ou jusqu'à vers=(x, y) ou (x, y, z)."""
        v = (self._x, self._y, self._z) if vers is None else (vers[0], vers[1], vers[2] if len(vers) > 2 else self._z)
        cle(self.racine, 'location', t1, (self._x, self._y, self._z))
        cle(self.racine, 'location', (t1 + t2) / 2, ((self._x + v[0]) / 2, (self._y + v[1]) / 2, max(self._z, v[2]) + hauteur))
        cle(self.racine, 'location', t2, v)
        self._x, self._y, self._z = v
        for s in (0, 1):
            self._bras(s, t1)
            self._bras(s, (t1 + t2) / 2, 0, 1.9)
            self._bras(s, t2)

    def vole(self, t1, t2, vers, penche=35):
        """Vole jusqu'à vers=(x, y, z), penché en avant."""
        cle(self.racine, 'location', t1, (self._x, self._y, self._z))
        dx, dy = vers[0] - self._x, vers[1] - self._y
        if abs(dx) + abs(dy) > 0.3:
            self.tourne(max(0, t1 - 0.2), t1 + 0.2, math.degrees(math.atan2(dx, -dy)))
        self._x, self._y, self._z = vers
        cle(self.racine, 'location', t2, vers)
        a = math.radians(penche)
        for t, x in ((t1, 0), (t1 + (t2 - t1) * 0.25, a), (t1 + (t2 - t1) * 0.75, a), (t2, 0)):
            cle(self.corps, 'rotation_euler', t, (x, 0, 0))
        self._bras(1, t1)
        self._bras(1, t1 + (t2 - t1) * 0.25, 2.6)
        self._bras(1, t1 + (t2 - t1) * 0.75, 2.6)
        self._bras(1, t2)

    def _garde(self, t1, t2, cote, *pose):
        for s in ((0, 1) if cote == 'deux' else (1,) if cote == 'droit' else (0,)):
            self._bras(s, t1)
            self._bras(s, t1 + 0.3, *pose)
            self._bras(s, max(t1 + 0.35, t2 - 0.3), *pose)
            self._bras(s, t2)

    def leve(self, t1, t2, cote='droit'):
        """Lève un bras vers le ciel (ou cote='deux'), et le garde levé jusqu'à t2."""
        self._garde(t1, t2, cote, 0, 2.5)

    def tend(self, t1, t2, cote='droit'):
        """Tend le bras devant soi : montrer, lancer un pouvoir, viser."""
        self._garde(t1, t2, cote, 1.57)

    def salue(self, t1, t2):
        """Fait coucou de la main droite."""
        self._bras(1, t1)
        n = max(2, int((t2 - t1) / 0.25))
        for i in range(1, n):
            self._bras(1, t1 + (t2 - t1) * i / n, 0, 2.5 + (0.3 if i % 2 else -0.3))
        self._bras(1, t2)

    def frappe(self, t, cote='droit'):
        """Un coup rapide : épée ou poing."""
        s = 1 if cote == 'droit' else 0
        self._bras(s, t - 0.25)
        self._bras(s, t - 0.1, 2.8)
        self._bras(s, t + 0.08, 0.7)
        self._bras(s, t + 0.4)

    def parle(self, t1, t2):
        """Bouge la bouche et la tête en parlant."""
        t, i = t1, 0
        cle(self.bouche, 'scale', t1, (1, 1, 1))
        while t < t2 - 0.12:
            t, i = t + 0.12, i + 1
            cle(self.bouche, 'scale', t, (1, 1, _hasard.choice((1, 2.6, 4.2))))
            if i % 3 == 0:
                cle(self.tete, 'rotation_euler', t, (_hasard.uniform(-0.08, 0.1), 0, _hasard.uniform(-0.1, 0.1)))
        cle(self.bouche, 'scale', t2, (1, 1, 1))
        cle(self.tete, 'rotation_euler', t2, (0, 0, 0))

    def regarde(self, t, cote=0, haut=0):
        """Tourne la tête : cote et haut en degrés."""
        cle(self.tete, 'rotation_euler', max(0, t - 0.25))
        cle(self.tete, 'rotation_euler', t, (math.radians(-haut), 0, math.radians(cote)))

    def tombe(self, t1, t2=None):
        """Tombe en arrière et reste au sol."""
        cle(self.corps, 'rotation_euler', t1, (0, 0, 0))
        cle(self.corps, 'location', t1, (0, 0, 0.62))
        cle(self.corps, 'rotation_euler', t2 or t1 + 0.5, (-1.5, 0, 0))
        cle(self.corps, 'location', t2 or t1 + 0.5, (0, 0.3, 0.2))


# ---------- les décors ----------
def immeuble(place, largeur=3, profondeur=3, hauteur=8, couleur=(0.35, 0.38, 0.45), allumees=0.5, fenetre=(1, 0.8, 0.45)):
    """Un immeuble. allumees : la part des fenêtres éclairées, de 0 à 1."""
    x, y, _ = place
    o = boite('Immeuble', (largeur, profondeur, hauteur), (x, y, place[2]), couleur, pivot='bas', arrondi=0.05)
    boite('Toit', (largeur * 0.5, profondeur * 0.5, 0.5), (0, 0, hauteur), tuple(c * 0.7 for c in couleur), o, pivot='bas')
    n, k = max(1, int(largeur / 0.8)), max(1, int((hauteur - 0.8) / 1.1))
    for i in range(n):
        for j in range(k):
            vif = _hasard.random() < allumees
            boite('Fenêtre', (0.42, 0.06, 0.62), ((i - (n - 1) / 2) * 0.8, -profondeur / 2, 0.9 + j * 1.1), fenetre if vif else (0.08, 0.1, 0.16), o, arrondi=0.01, lumiere=1.0 if vif else 0, brillant=0.8)
    return o


def ville(n=10, y=12, largeur=40, couleur=(0.3, 0.33, 0.42), allumees=0.5):
    """Une rangée d'immeubles au fond, devant la caméra."""
    return [immeuble(((i - (n - 1) / 2) * largeur / n, y + _hasard.uniform(0, 4), 0), _hasard.uniform(2.4, 3.8), 3, _hasard.uniform(5, 15),
                     tuple(max(0, c * _hasard.uniform(0.75, 1.25)) for c in couleur), allumees) for i in range(n)]


def arbre(place, hauteur=3, couleur=(0.16, 0.42, 0.18)):
    o = cylindre('Tronc', 0.14, hauteur * 0.45, place, (0.3, 0.18, 0.09), pivot='bas')
    for i in range(3):
        cylindre('Feuilles', hauteur * (0.32 - i * 0.07), hauteur * 0.36, (0, 0, hauteur * (0.3 + i * 0.2)), couleur, o, rayon2=0.02, pivot='bas', arrondi=0.03)
    return o


def rocher(place, taille=1, couleur=(0.35, 0.33, 0.32)):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=taille)
    for v in bm.verts:
        v.co *= _hasard.uniform(0.78, 1.12)
        v.co.z *= 0.75
    return _objet('Rocher', bm, place, couleur, None, 0, False, brillant=0.1)


def montagne(place, rayon=8, hauteur=9, couleur=(0.32, 0.3, 0.36)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=11, radius1=rayon, radius2=rayon * 0.12, depth=hauteur)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2)
    for v in bm.verts:
        v.co += Vector((_hasard.uniform(-1, 1), _hasard.uniform(-1, 1), _hasard.uniform(-0.6, 0.6))) * rayon * 0.07
        v.co.z += hauteur / 2
    return _objet('Montagne', bm, place, couleur, None, 0, False, brillant=0.05)


def etoiles(n=160, rayon=70):
    """Un ciel étoilé. À utiliser avec scene(..., ciel=(0.005, 0.006, 0.02))."""
    m = matiere((1, 1, 1), lumiere=3)
    bm = bmesh.new()
    for _ in range(n):
        a, h = _hasard.uniform(0, 2 * math.pi), _hasard.uniform(0.02, 1)
        d = Vector((math.cos(a) * math.sqrt(1 - h * h), math.sin(a) * math.sqrt(1 - h * h), h)) * rayon
        r = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=_hasard.uniform(0.05, 0.16))
        for v in r['verts']:
            v.co += d
    return _objet('Étoiles', bm, (0, 0, 0), m, None, 0, False)


def planete(place, rayon=6, couleur=(0.8, 0.4, 0.2), anneaux=None):
    o = boule('Planète', rayon, place, couleur, brillant=0.15)
    if anneaux:
        a = anneau('Anneaux', rayon * 1.6, rayon * 0.12, (0, 0, 0), anneaux, o)
        a.scale = (1, 0.12, 1)
        a.rotation_euler = (math.radians(70), math.radians(15), 0)
    return o


def lumiere(place, couleur=(1, 1, 1), force=300, taille=1.5):
    """Une lampe ronde et douce."""
    l = bpy.data.lights.new('Lampe', 'POINT')
    l.color, l.energy, l.shadow_soft_size = couleur, force, taille
    return _poser(bpy.data.objects.new('Lampe', l), place)


# ---------- les effets ----------
def portail(place, rayon=1.6, couleur=(0.3, 0.6, 1), t1=0, t2=None):
    """Un anneau de lumière qui s'ouvre à t1 et tourne."""
    o = anneau('Portail', rayon, 0.09, place, couleur, lumiere=1.3)
    f = cylindre('Voile', rayon * 0.97, 0.03, (0, 0.05, 0), tuple(c * 0.55 for c in couleur), o, arrondi=0, lumiere=0.8)
    f.rotation_euler = (math.radians(90), 0, 0)
    for i in range(8):
        a = i * math.pi / 4
        boule('Étincelle', 0.1, (math.cos(a) * rayon, 0, math.sin(a) * rayon), (1, 1, 1), o, lumiere=3)
    cle(o, 'scale', t1, (0.001,) * 3)
    cle(o, 'scale', t1 + 0.6, (1, 1, 1))
    fin = t2 if t2 is not None else (bpy.context.scene.frame_end / IPS)
    cle(o, 'rotation_euler', t1, (0, 0, 0), doux=False)
    cle(o, 'rotation_euler', fin, (0, (fin - t1) * 1.5, 0), doux=False)
    if t2 is not None:
        cle(o, 'scale', t2 - 0.4, (1, 1, 1))
        cle(o, 'scale', t2, (0.001,) * 3)
    lumiere((place[0], place[1] - 0.8, place[2]), couleur, 260)
    return o


def rayon(t1, t2, de, vers, couleur=(1, 0.2, 0.15), epaisseur=0.05):
    """Un rayon laser entre deux points, visible de t1 à t2."""
    a, b = Vector(de), Vector(vers)
    o = cylindre('Rayon', epaisseur, (b - a).length, (a + b) / 2, couleur, arrondi=0, lumiere=1.4)
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    visible(o, t1, t2)
    return o


def eclair(t, haut, bas, couleur=(0.75, 0.85, 1)):
    """Un éclair en zigzag, avec son flash."""
    p, q = Vector(haut), Vector(bas)
    l = [p.lerp(q, i / 7) + (Vector((_hasard.uniform(-0.7, 0.7), 0, 0)) if 0 < i < 7 else Vector()) for i in range(8)]
    for a, b in zip(l, l[1:]):
        rayon(t, t + 0.18, a, b, couleur, 0.045)
    k = lumiere((bas[0], bas[1] - 1, bas[2] + 3), couleur, 0, 0.5).data
    for d, e in ((-0.05, 0), (0, 2500), (0.12, 300), (0.2, 0)):
        k.energy = e
        k.keyframe_insert(data_path='energy', frame=image(t + d))


def explosion(t, place, taille=1.5, couleur=(1, 0.45, 0.08)):
    """Des éclats, une boule de feu et un flash à l'instant t."""
    c = Vector(place)
    f = boule('Feu', 0.5, place, couleur, lumiere=1.5)
    for d, s in ((0, 0.01), (0.12, taille * 1.5), (0.4, 0.01)):
        cle(f, 'scale', t + d, (s,) * 3)
    visible(f, t, t + 0.42)
    for _ in range(22):
        d = Vector((_hasard.uniform(-1, 1), _hasard.uniform(-1, 1), _hasard.uniform(0, 1.3))).normalized() * taille * _hasard.uniform(1, 2.4)
        e = _hasard.uniform(0.08, 0.2) * taille
        o = boite('Éclat', (e, e, e), place, couleur if _hasard.random() < 0.6 else (0.12, 0.1, 0.1), arrondi=0.01, lumiere=1.5)
        cle(o, 'location', t, c)
        cle(o, 'location', t + 0.35, c + d)
        cle(o, 'location', t + 1.1, c + d * 1.25 - Vector((0, 0, max(0, (c + d * 1.25).z - e / 2) if c.z < 4 else 3)))
        cle(o, 'rotation_euler', t, (0, 0, 0))
        cle(o, 'rotation_euler', t + 1.1, tuple(_hasard.uniform(-6, 6) for _ in range(3)))
        cle(o, 'scale', t + 1.1, (1, 1, 1))
        cle(o, 'scale', t + 1.6, (0.001,) * 3)
        visible(o, t, t + 1.65)
    k = lumiere((c.x, c.y - 0.5, c.z + 1), couleur, 0, 1).data
    for d, e in ((-0.05, 0), (0.06, 1800 * taille), (0.6, 0)):
        k.energy = e
        k.keyframe_insert(data_path='energy', frame=image(t + d))


def pluie(t1, t2, centre=(0, 0), largeur=14, n=140, couleur=(0.6, 0.75, 1)):
    """De la pluie de t1 à t2."""
    m = matiere(couleur, lumiere=0.5)
    for _ in range(n):
        x, y, v, d = centre[0] + _hasard.uniform(-1, 1) * largeur / 2, centre[1] + _hasard.uniform(-1, 1) * largeur / 2, _hasard.uniform(0.5, 0.75), _hasard.uniform(0, 0.7)
        o = boite('Goutte', (0.018, 0.018, 0.4), (x, y, 9), m, arrondi=0)
        t = t1 + d
        while t + v <= t2:
            cle(o, 'location', t, (x, y, 9), doux=False)
            cle(o, 'location', t + v, (x, y, -0.4), doux=False)
            t += v + 1 / IPS
        visible(o, t1, t2)


# ---------- les caméras ----------
def _vise(de, vers):
    return (Vector(vers) - Vector(de)).to_track_quat('-Z', 'Y').to_euler()


def plan(t1, t2, depuis, vers, depuis2=None, vers2=None, focale=35, secoue=0.0):
    """Un plan du film, de t1 à t2 : la caméra est en depuis et vise vers. depuis2 / vers2 : où elle arrive à la fin (travelling).
    Les plans se suivent : le t1 de l'un est le t2 du précédent. secoue : 0.05 à 0.2 pour un choc."""
    s = bpy.context.scene
    d = bpy.data.cameras.new('Plan %g s' % t1)
    d.lens, d.clip_end = focale, 500
    o = _poser(bpy.data.objects.new(d.name, d), depuis)
    o.rotation_mode = 'XYZ'
    a, b = Vector(depuis), Vector(depuis2 or depuis)
    v, w = Vector(vers), Vector(vers2 or vers)
    n = max(1, int((t2 - t1) * (8 if secoue else 4)))
    avant = None
    for i in range(n + 1):
        k = i / n
        k = k * k * (3 - 2 * k)
        p, q = a.lerp(b, k), v.lerp(w, k)
        if secoue:
            p = p + Vector((_hasard.uniform(-1, 1), 0, _hasard.uniform(-1, 1))) * secoue
        r = _vise(p, q)
        if avant:
            r.make_compatible(avant)
        avant = r.copy()
        cle(o, 'location', t1 + (t2 - t1) * i / n, p, doux=False)
        cle(o, 'rotation_euler', t1 + (t2 - t1) * i / n, r, doux=False)
    m = s.timeline_markers.new(d.name, frame=image(t1))
    m.camera = o
    if s.camera is None or image(t1) <= 1:
        s.camera = o
    return o


def titre(t1, t2, texte, couleur=(1, 0.85, 0.3), fond=(0.02, 0.02, 0.05)):
    """Un carton de titre plein écran, de t1 à t2. C'est un plan : pas besoin d'appeler plan() pour ces secondes."""
    global _titres
    _titres = globals().get('_titres', 0) + 1
    y = -400 - 40 * _titres
    boite('Fond du titre', (60, 0.2, 40), (0, y + 3, 0), fond, arrondi=0, lumiere=0.6)
    c = bpy.data.curves.new('Titre', 'FONT')
    c.body, c.align_x, c.align_y, c.extrude, c.bevel_depth = texte, 'CENTER', 'CENTER', 0.06, 0.012
    lignes = texte.split('\n')
    c.size = min(1.5, 9.6 / max(4, max(len(l) for l in lignes)), 4.2 / len(lignes))
    c.materials.append(matiere(couleur, lumiere=1.4))
    o = _poser(bpy.data.objects.new('Titre', c), (0, y, 0))
    o.rotation_euler = (math.radians(90), 0, 0)
    cle(o, 'scale', t1, (0.9,) * 3)
    cle(o, 'scale', t2, (1.05,) * 3)
    return plan(t1, t2, (0, y - 9, 0), (0, y, 0), focale=45)
