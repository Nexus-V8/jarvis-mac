/* Aperçu des réglages en un seul fichier, à ouvrir dans un navigateur. L’application n’en a pas besoin. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const lire=f=>fs.readFileSync(path.join(__dirname,'..','Interface',f),'utf8');
const css=lire('style.css'),js=lire('reglages.js'),bureau=lire('bureau.js'),h=t=>"'sha256-"+crypto.createHash('sha256').update(t).digest('base64')+"'";
fs.writeFileSync(path.join(__dirname,'..','Apercu-Reglages.html'),lire('index.html')
 .replace("script-src 'self'; style-src 'self';","script-src "+h(bureau)+" "+h(js)+"; style-src "+h(css)+";")
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>').replace('<script defer src="bureau.js"></script>\n<script defer src="reglages.js"></script>','')
 .replace('</body>',()=>'<script>'+bureau+'</script>\n<script>'+js+'</script>\n</body>'));
