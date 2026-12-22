"""Gathers the motion layers into one script, so the page owns their clock.
Run after plates.py full:  python3 bundle.py"""
import glob, json, os, re
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'plates'); o = {}
for f in sorted(glob.glob(D + '/*.fx.svg')): o[os.path.basename(f)[:-7]] = open(f).read().replace('<svg ', '<svg class="fx" ', 1)
open(os.path.join(D, 'fx.js'), 'w').write('/* built by engine/bundle.py from the .fx.svg files */\nwindow.FX = ' + json.dumps(o, ensure_ascii=False).replace('</', '<\\/') + ';\n')
print(len(o), 'motion layers,', os.path.getsize(os.path.join(D, 'fx.js'))//1024, 'KB')
