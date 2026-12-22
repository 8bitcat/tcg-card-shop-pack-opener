# Tornsidan med före och efter: python tools/omritning-sida.py
import os, glob
from PIL import Image
UT = 'D:/GamesProjects/kontrolltorn/app/rapporter/tcg-card-shop-pack-opener-omritning'
os.makedirs(UT + '/b', exist_ok=True)
S = [
 ('butiken', 'Butiken', 'Rummet, hyllorna, vitrinen, disken, spelborden, dörren mot hamnen, dekoren och inredningen.', [('butik-full', 'Full butik'), ('butik-vinter', 'Vinterbutiken'), ('butik-borjan', 'I början'), ('butik-ny', 'Första starten')]),
 ('korten', 'Korten och varelserna', 'Alla 240 kort: ett landskap per element och serie, volym i varelserna, nya ramar, sköld för anfall och hjärta för liv.', [('kortark', 'Grundserierna, ryggarna, paketen, lådorna och ikonerna'), ('kortark-exp', 'Stjärnfallet'), ('kort', 'Kortet'), ('kort-vant', 'Kortet vänt')]),
 ('albumet', 'Albumet', 'Alla serier, med luckorna för korten som saknas.', [(f'album-{a}', n) for a, n in [('glod', 'Glöd'), ('mossa', 'Mossa'), ('storm', 'Storm'), ('tidvatten', 'Tidvatten'), ('skugga', 'Skugga'), ('stjarnfallet', 'Stjärnfallet'), ('kristall', 'Kristall'), ('korall', 'Korall'), ('frostglans', 'Frostglans')]]),
 ('paketen', 'Öppna paket', 'Paketen i blank folie, spelmattan, korthögen och strålarna runt ett legendariskt kort.', [('paket', 'Paketet'), ('paket-rivs', 'Paketet rivs'), ('paket-stjarnfallet', 'Stjärnfallets paket'), ('hog', 'Korthögen'), ('hog-stjarnrygg', 'Stjärnryggen'), ('legendariskt', 'Legendariskt kort'), ('valj-paket', 'Välj paket')]),
 ('duellen', 'Duellen', 'En spelmatta var, guldlinje, energikristaller och korten på bordet med sitt landskap.', [('duell-start', 'Starten'), ('duell-mitt', 'Mitt i matchen'), ('dueller', 'Duellerna'), ('turnering', 'Fredagsturneringen'), ('lek', 'Leken')]),
 ('kop', 'Köp och gåvor', 'Större bilder på allt som går att köpa. Priserna är oförändrade.', [('kop', 'Köp'), ('erbjudande', 'Erbjudande'), ('gava', 'Gratispaketet'), ('pass', 'Säsongspasset'), ('handelse', 'Frostglans')]),
 ('rutor', 'Rutorna', 'Paneler, knappar, listor och ikoner.', [('grossisten', 'Grossisten'), ('hylla', 'Hyllan'), ('bygg', 'Bygg ut'), ('inred', 'Inred'), ('vitrinen', 'Vitrinen'), ('kassa', 'Kassan'), ('rykte', 'Rykte'), ('topplista', 'Topplistan'), ('kompisar', 'Kompisar'), ('medan-du-var-borta', 'Medan du var borta'), ('installningar', 'Inställningar'), ('sprak', 'Språk'), ('notiser', 'Notiser'), ('fler-spel', 'Fler spel')]),
 ('ikon', 'Appikonen', 'Ny ikon i samma grafik. Den följer med nästa appversion.', [('ikon', 'Ikonen')]),
]
CSS = open(UT.replace('tcg-card-shop-pack-opener', 'pixelcity') + '/index.html', encoding='utf8').read().split('<style>')[1].split('</style>')[0]
n, ut = 0, ''
for id_, rub, text, L in S:
    ut += f'<section id="{id_}"><h2>{rub} <span>{len(L)} vyer</span></h2><p style="color:#cfc4ad;margin:0 0 8px">{text}</p>'
    for f, namn in L:
        par = ''
        for t, tt, k in [('fore', 'Före', ''), ('efter', 'Efter', ' class="e"')]:
            im = Image.open(f'tools/out/omritning/{f}-{t}.png').convert('RGB')
            if im.width > 1500: im = im.resize((1500, round(im.height * 1500 / im.width)), Image.LANCZOS)
            im.save(f'{UT}/b/{f}-{t}.jpg', quality=88)
            par += f'<figure><img loading="lazy" src="b/{f}-{t}.jpg" alt="{tt}: {namn}"><figcaption{k}>{tt}</figcaption></figure>'
        ut += f'<h3 style="margin:18px 0 6px">{namn}</h3><div class="par">{par}</div>'; n += 1
    ut += '</section>'
nav = ' '.join(f'<a href="#{a}">{b}</a>' for a, b, *_ in S)
html = f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TCG Card Shop – omritningen, före och efter</title>
<style>{CSS}
.par{{max-width:900px}}</style></head><body>
<header><h1>TCG Card Shop: Pack Opener – omritningen</h1><p>{n} vyer, före till vänster och efter till höger. Allt är ritat i kod i spelets egen stil av Opus 5.6. Figurerna (kunderna, ägaren och biträdet) är Drömgårdens egna och är kvar som de var. Ute i självuppdateringen 1.0.3 den 22 december 2026.</p></header>
<nav>{nav}</nav><main>{ut}</main></body></html>'''
open(UT + '/index.html', 'w', encoding='utf8', newline='\n').write(html); print(n, 'vyer')
