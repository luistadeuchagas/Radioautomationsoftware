"""Gera build/icon.png e build/icon.ico (microfone verde sobre preto).

O ícone é gerado na hora da build porque arquivos binários não são
versionados neste repositório. Roda com Pillow: pip install pillow.
"""
import os
from PIL import Image, ImageDraw

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "build")
os.makedirs(OUT, exist_ok=True)

SIZE = 512
img = Image.new("RGB", (SIZE, SIZE), (0, 0, 0))
d = ImageDraw.Draw(img)

# Anel verde neon ao redor
d.ellipse([28, 28, SIZE - 28, SIZE - 28], outline=(34, 224, 122), width=14)

# Corpo do microfone
d.rounded_rectangle([206, 110, 306, 300], radius=50, fill=(34, 224, 122))
# Detalhe: grade do microfone
for y in (160, 200, 240):
    d.line([(222, y), (290, y)], fill=(4, 20, 10), width=8)

# Arco do suporte
d.arc([156, 210, 356, 410], start=0, end=180, fill=(34, 224, 122), width=16)
# Haste e base
d.line([(256, 410), (256, 452)], fill=(34, 224, 122), width=16)
d.line([(196, 452), (316, 452)], fill=(34, 224, 122), width=16)

# Ondas sonoras laterais
for x, top, bottom in ((96, 210, 302), (128, 240, 272), (384, 240, 272), (416, 210, 302)):
    d.line([(x, top), (x, bottom)], fill=(34, 224, 122), width=12)

png_path = os.path.join(OUT, "icon.png")
ico_path = os.path.join(OUT, "icon.ico")
img.save(png_path, "PNG")
img.save(ico_path, "ICO", sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
print("icon.png e icon.ico gerados em", OUT)
