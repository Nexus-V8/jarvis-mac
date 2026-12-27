#!/bin/zsh -f
# Compile JARVIS sur ce Mac, sans sudo. Télécharge une seule chose : la voix IA (environ 140 Mo).
set -eu
umask 077
cd -- "${0:A:h}"
function arret() { print -r -- "$1"; exit 1 }
[[ "$(/usr/bin/uname -s)" == Darwin ]] || arret "Ce programme est destiné à macOS."
version=$(/usr/bin/sw_vers -productVersion)
(( ${version%%.*} >= 14 )) || arret "JARVIS demande macOS 14 (Sonoma) ou plus récent."
print 'JARVIS 2 · Installation'
if ! /usr/bin/xcode-select -p >/dev/null 2>&1 || ! /usr/bin/xcrun --sdk macosx --show-sdk-path >/dev/null 2>&1; then
  print "Il manque les outils Apple. Accepte leur installation, attends la fin, puis relance ce fichier."
  /usr/bin/xcode-select --install || true
  exit 0
fi
sources=(main Oreille Oeil Bouche Bulle Esprit Mains Installeur Intendant Messagerie Videaste Imprimante Sante Atelier Lecteur Navigateur Photographe Studio Ajouts Appairage EtatReel Systeme Reglages)
for f in Interface/{index.html,reglages.js,bureau.js,style.css} Cerveau/{lien,prenom,studio,promenade,bureaux,soutien,cerveau,ecoute,installer,mblock,regard,veille,messagerie,imprimante,sante,atelier,recherche,courrier,memoire,etatreel,chef,outils,sites,ajouts,equipe}.js Cerveau/logiciels.txt Cerveau/bulle.sb Cerveau/{studio.sb,studio-images.sb,studio.py,figurines.py,realiste.py} Sante/raccourci.plist Outils/signature.zsh Sources/{Jarvis.h,Detecteur.h,Detecteur.c,VoixIA.h,VoixIA.c,Echo.h,Echo.c,Boites.h,Boites.c,Film.h,Film.c,Reseau.h,Reseau.c,VoixIA/c-api.h,Info.plist,Jarvis.icns} Sources/${^sources}.m Sources/Speex/{mdf,preprocess,filterbank,fftwrap,smallft,resample}.c; do
  [[ -f "$f" && ! -L "$f" ]] || arret "Fichier manquant · $f"
done
racine="$HOME/Applications"; cible="$racine/JARVIS.app"
/bin/mkdir -p "$racine"
chantier=$(/usr/bin/mktemp -d "$racine/.jarvis-construction.XXXXXX")
trap '/bin/rm -rf -- "$chantier"' EXIT
app="$chantier/JARVIS.app"; c="$app/Contents"
/bin/mkdir -p "$c/MacOS" "$c/Resources"
print 'Compilation, quelques secondes…'
/usr/bin/xcrun --sdk macosx clang -O2 -mmacosx-version-min=14.0 -c Sources/Detecteur.c -o "$chantier/Detecteur.o" &&
/usr/bin/xcrun --sdk macosx clang -O2 -mmacosx-version-min=14.0 -c Sources/VoixIA.c -o "$chantier/VoixIA.o" &&
/usr/bin/xcrun --sdk macosx clang -O2 -mmacosx-version-min=14.0 -c Sources/Boites.c -o "$chantier/Boites.o" &&
/usr/bin/xcrun --sdk macosx clang -O2 -mmacosx-version-min=14.0 -c Sources/Film.c -o "$chantier/Film.o" &&
/usr/bin/xcrun --sdk macosx clang -O2 -mmacosx-version-min=14.0 -c Sources/Reseau.c -o "$chantier/Reseau.o" &&
/usr/bin/xcrun --sdk macosx clang -O2 -mmacosx-version-min=14.0 -ISources/Speex -c Sources/Echo.c -o "$chantier/Echo.o" || arret "La compilation a échoué. Garde le premier message d’erreur."
# Annuleur d’écho de Xiph.org, livré avec JARVIS : rien à télécharger.
for f in mdf preprocess filterbank fftwrap smallft resample; do
  /usr/bin/xcrun --sdk macosx clang -O2 -w -mmacosx-version-min=14.0 -DHAVE_CONFIG_H -ISources/Speex -c "Sources/Speex/$f.c" -o "$chantier/speex-$f.o" || arret "La compilation a échoué. Garde le premier message d’erreur."
done
[[ -f "$chantier/Echo.o" ]] || arret "La compilation a échoué. Garde le premier message d’erreur."
/usr/bin/xcrun --sdk macosx clang -fobjc-arc -fblocks -O2 -Wall -Wno-deprecated-declarations -mmacosx-version-min=14.0 \
  Sources/${^sources}.m "$chantier/Detecteur.o" "$chantier/VoixIA.o" "$chantier/Echo.o" "$chantier/Boites.o" "$chantier/Film.o" "$chantier/Reseau.o" "$chantier"/speex-*.o -lsqlite3 \
  -framework Cocoa -framework WebKit -framework AVFoundation -framework Speech -framework JavaScriptCore -framework QuartzCore -framework EventKit -framework Contacts \
  -framework ApplicationServices -framework Carbon -framework ScreenCaptureKit -framework Vision -framework ServiceManagement -framework Security -framework CoreMedia -framework CoreVideo -framework CoreImage -framework ImageIO -framework UniformTypeIdentifiers \
  -o "$c/MacOS/JARVIS" || arret "La compilation a échoué. Garde le premier message d’erreur."
/bin/cp Sources/Info.plist "$c/"; /bin/cp Sources/Jarvis.icns "$c/Resources/"
/bin/cp -R Interface Cerveau Sante "$c/Resources/"
# Signature locale, la même à chaque installation : macOS garde alors les autorisations (voir Outils/signature.zsh).
. ./Outils/signature.zsh
signature_garder_nom "$cible" "$app"; interne=$(signature_nom_interne "$app")
signature_signer "$app"
/usr/bin/codesign --verify --strict "$app"
# Voix IA : fichiers officiels, vérifiés par leur empreinte. Un échec n’empêche pas JARVIS de marcher.
voix="$HOME/Library/Application Support/JARVIS/Voix"
function installer_voix() {
  local d="$chantier/voix" roue empreinte
  if [[ "$(/usr/bin/uname -m)" == arm64 ]]; then
    roue='23/9b/28d6b76762ced68a3f90328b14117edece2e833f276526b4ef24a1d1197e/sherpa_onnx_core-2.0.4-py3-none-macosx_11_0_arm64.whl'
    empreinte='e5ee190b0ec1ffb00b8bacb1b4b3aed1ad6ae4d4d16b9a4f245244cfe9c18e4a'
  else
    roue='45/a3/2f56430a1ee89285ff7777d340a1ea243cec3344e72d2c57b8987477fdb2/sherpa_onnx_core-2.0.4-py3-none-macosx_10_15_x86_64.whl'
    empreinte='aa987e6d3bc75b09608cb15b77d6310f5ca68e20c0ed0fd47cf973b1b3f852ca'
  fi
  /bin/mkdir -p "$d/m" "$d/r" "$d/pret/lib" || return 1
  /usr/bin/curl -fL --retry 3 --progress-bar -o "$d/m.tar.bz2" 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2' || return 1
  /usr/bin/curl -fL --retry 3 --progress-bar -o "$d/r.zip" "https://files.pythonhosted.org/packages/$roue" || return 1
  print -r -- "82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427  $d/m.tar.bz2" | /usr/bin/shasum -a 256 -c - >/dev/null || return 1
  print -r -- "$empreinte  $d/r.zip" | /usr/bin/shasum -a 256 -c - >/dev/null || return 1
  /usr/bin/tar -xjf "$d/m.tar.bz2" -C "$d/m" || return 1
  /usr/bin/unzip -q "$d/r.zip" 'sherpa_onnx/lib/*' -d "$d/r" || return 1
  /bin/mv "$d/r/sherpa_onnx/lib/libonnxruntime.dylib" "$d/r/sherpa_onnx/lib/libsherpa-onnx-c-api.dylib" "$d/pret/lib/" || return 1
  /bin/mv "$d/m/sherpa-onnx-supertonic-3-tts-int8-2026-05-11" "$d/pret/modele" || return 1
  print 'sherpa-onnx 2.0.4, Supertonic 3' > "$d/pret/complet" || return 1
  /bin/mkdir -p "${voix:h}" || return 1
  /bin/rm -rf -- "$voix"
  /bin/mv "$d/pret" "$voix"
}
if [[ ! -f "$voix/complet" ]]; then
  print 'Téléchargement de la voix IA, environ 140 Mo. Une seule fois.'
  installer_voix || print "La voix IA n’a pas pu être installée. JARVIS gardera la voix du Mac. Relance ce fichier pour réessayer."
fi
if [[ -e "$cible" || -L "$cible" ]]; then
  # À lire AVANT de mettre l’ancienne version à la corbeille : la carte d’identité des deux apps.
  ancienne=$(signature_exigence "$cible"); nouvelle=$(signature_exigence "$app")
  print 'L’ancienne version part à la corbeille.'
  /usr/bin/pkill -f "$cible/Contents/MacOS/JARVIS" 2>/dev/null || true
  /bin/sleep 1
  /bin/mv "$cible" "$HOME/.Trash/JARVIS ancienne $(/bin/date +%Y-%m-%d-%H%M%S).app"
  if signature_pareille "$ancienne" "$nouvelle"; then
    print 'Même signature qu’avant : tes autorisations sont gardées.'
  else
    # Cette fois la signature n’est pas la même (première installation avec la signature stable, ou signature anonyme) :
    # macOS lie ces autorisations à l’ancienne version. On les remet à zéro pour JARVIS seulement, tu les redonnes une fois.
    print 'La signature change cette fois : macOS te redemandera les autorisations, une seule fois.'
    /usr/bin/tccutil reset ScreenCapture "$interne" >/dev/null 2>&1 || true
    /usr/bin/tccutil reset SystemPolicyAllFiles "$interne" >/dev/null 2>&1 || true
    /usr/bin/tccutil reset Accessibility "$interne" >/dev/null 2>&1 || true
  fi
fi
/bin/mv "$app" "$cible"
print "C’est installé. Accepte le micro et la reconnaissance vocale, et dis-lui ton prénom si elle te le demande. Ensuite, dis « Jarvis »."
/usr/bin/open "$cible"
