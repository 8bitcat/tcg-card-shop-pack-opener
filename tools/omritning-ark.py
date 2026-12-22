# Kontaktark av efterbilderna: python tools/omritning-ark.py [efter] → tools/out/omritning/ark-N.png (8 per ark)
import sys, glob
from PIL import Image
typ = sys.argv[1] if len(sys.argv) > 1 else 'efter'
F = sorted(glob.glob(f'tools/out/omritning/*-{typ}.png'))
F = [f for f in F if 'kortark' not in f]
for n in range(0, len(F), 8):
    ark = Image.new('RGB', (4 * 500, 2 * 1090), (20, 20, 20))
    for i, f in enumerate(F[n:n + 8]):
        im = Image.open(f).convert('RGB'); im = im.resize((495, round(im.height * 495 / im.width)), Image.LANCZOS)
        ark.paste(im, ((i % 4) * 500, (i // 4) * 1090))
    ark.save(f'tools/out/omritning/ark-{n // 8}.png'); print(n // 8, [f.replace('\\', '/').split('/')[-1][:-len(typ) - 5] for f in F[n:n + 8]])
