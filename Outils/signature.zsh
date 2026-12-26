# Signature locale stable de JARVIS. Chargée par Installer.command et par Tests/signature.test.cjs.
#
# Pourquoi : macOS reconnaît une app, pour ses autorisations (écran, disque, accessibilité…), par sa signature.
# Une signature « anonyme » (--sign -) change à chaque compilation : macOS croit voir une autre app et oublie tout.
# Un certificat à l’utilisateur, créé une fois sur ce Mac, donne la même carte d’identité à chaque installation.
# Rien ici ne demande de mot de passe administrateur, et le certificat ne quitte jamais le trousseau de la session.
#
# Réglages possibles, surtout pour les tests : SIGNATURE_NOM, SIGNATURE_TROUSSEAU.
: ${SIGNATURE_NOM:=JARVIS Local}
: ${SIGNATURE_TROUSSEAU:=$HOME/Library/Keychains/login.keychain-db}
SIGNATURE_MODE=anonyme   # devient « stable » quand le certificat a servi

# Le nom interne d’une app (« local.quelquechose »). macOS y attache les autorisations, les réglages et les clés du trousseau.
function signature_nom_interne() { /usr/bin/plutil -extract CFBundleIdentifier raw -o - "$1/Contents/Info.plist" 2>/dev/null }

# Une JARVIS installée avant garde son nom interne : sinon elle perdrait ses autorisations, ses réglages et ses clés.
function signature_garder_nom() {
  local avant
  avant=$(signature_nom_interne "$1") || return 0
  [[ "$avant" =~ '^local\.[a-z0-9.-]{1,60}$' ]] || return 0
  /usr/bin/plutil -replace CFBundleIdentifier -string "$avant" "$2/Contents/Info.plist"
}

# Affiche l’empreinte du certificat s’il existe dans le trousseau. Code 1 sinon.
# (Un certificat fait maison est « non approuvé » pour macOS : c’est normal, codesign le prend quand même par son empreinte.)
function signature_identite() {
  local h
  h=$(/usr/bin/security find-identity -p codesigning "$SIGNATURE_TROUSSEAU" 2>/dev/null | /usr/bin/awk -v n="\"$SIGNATURE_NOM\"" 'index($0,n){print $2; exit}')
  [[ -n "$h" ]] || return 1
  print -r -- "$h"
}

# Crée le certificat (valable dix ans) et le range dans le trousseau. Code 1 si quelque chose échoue.
function signature_creer() {
  local d mdp code um
  um=$(umask); umask 077
  d=$(/usr/bin/mktemp -d "${TMPDIR:-/tmp}/jarvis-signature.XXXXXX") || { umask $um; return 1 }
  mdp=$(/usr/bin/openssl rand -hex 12)
  print -r -- "[req]
distinguished_name=dn
x509_extensions=ext
prompt=no
[dn]
CN=$SIGNATURE_NOM
[ext]
basicConstraints=critical,CA:false
keyUsage=critical,digitalSignature
extendedKeyUsage=critical,codeSigning" > "$d/conf"
  # Le mot de passe du fichier .p12 est tiré au hasard et le fichier est effacé tout de suite : il ne sert qu’à l’import.
  /usr/bin/openssl req -x509 -newkey rsa:2048 -nodes -keyout "$d/k.pem" -out "$d/c.pem" -days 3650 -config "$d/conf" >/dev/null 2>&1 &&
  /usr/bin/openssl pkcs12 -export -inkey "$d/k.pem" -in "$d/c.pem" -out "$d/id.p12" -passout "pass:$mdp" >/dev/null 2>&1 &&
  /usr/bin/security import "$d/id.p12" -k "$SIGNATURE_TROUSSEAU" -P "$mdp" -T /usr/bin/codesign >/dev/null 2>&1
  code=$?
  /bin/rm -rf -- "$d"; umask $um
  return $code
}

# La carte d’identité d’une app : ce que macOS retient pour ses autorisations. Vide si l’app n’est pas signée.
function signature_exigence() {
  /usr/bin/codesign -d -r- "$1" 2>&1 | /usr/bin/sed -n 's/^[# ]*designated => //p'
}

# Vrai si les autorisations de l’ancienne app valent pour la nouvelle : même carte d’identité, et pas une carte
# « anonyme » (celle-là contient l’empreinte exacte du programme, donc change à chaque compilation).
function signature_pareille() {
  [[ -n "$1" && "$1" != *cdhash* && "$1" == "$2" ]]
}

# Signe l’app : avec le certificat (créé au besoin), sinon, en dernier recours, en anonyme pour que JARVIS marche quand même.
function signature_signer() {
  local app="$1" h err="" ligne
  SIGNATURE_MODE=anonyme
  if ! h=$(signature_identite); then
    print "Je crée ta signature locale « $SIGNATURE_NOM ». Elle reste sur ce Mac, dans ton trousseau."
    print "Si macOS te demande ton mot de passe pour « codesign », choisis « Toujours autoriser »."
    signature_creer && h=$(signature_identite) || h=""
  fi
  if [[ -n "$h" ]]; then
    if err=$(/usr/bin/codesign --force --sign "$h" --keychain "$SIGNATURE_TROUSSEAU" --timestamp=none "$app" 2>&1); then
      SIGNATURE_MODE=stable; return 0
    fi
  fi
  ligne=${${(f)err}[1]}
  print "La signature stable n’a pas marché${ligne:+ ($ligne)}."
  print "JARVIS marchera, mais macOS oubliera ses autorisations à la prochaine installation."
  /usr/bin/codesign --force --sign - --timestamp=none "$app"
}
