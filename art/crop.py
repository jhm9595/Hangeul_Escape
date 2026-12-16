from PIL import Image
import sys, re
src = open(r'C:/secjob/Hanguel_Escape/art/scene.py', encoding='utf8').read()
B = re.findall(r"key='(\w+)', px=\((\d+), (\d+)\)", src)
ims = [Image.open(f'C:/secjob/Hanguel_Escape/art/out/preview_{s}.png').convert('RGB') for s in sys.argv[1:]]
r = 110
out = Image.new('RGB', (4 * 420, len(ims) * 420))
for j, im in enumerate(ims):
    for i, (k, x, y) in enumerate(B):
        x, y = int(x), int(y)
        out.paste(im.crop((x - r, y - r, x + r, y + r)).resize((420, 420), Image.LANCZOS).point(lambda v: min(255, int(v * 1.6))), (i * 420, j * 420))
out.save('C:/secjob/Hanguel_Escape/art/out/crops.png')
