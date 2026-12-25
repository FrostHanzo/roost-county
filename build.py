# Run after changing any file: rebuilds sw.js (so installed copies update) and the zip download.
import hashlib, json, os, zipfile
R = os.path.dirname(os.path.abspath(__file__)); P = lambda f: os.path.join(R, f)
files = ['index.html', 'fonts.css', 'lib/three.min.js', 'manifest.webmanifest'] + sorted(f for f in os.listdir(R) if f.endswith('.js') and f not in ('sw.js', 'sw.template.js')) + sorted(d + '/' + f for d in ('icons',) for f in os.listdir(P(d)))
songs = sorted('songs/' + f for f in os.listdir(P('songs')))
v = hashlib.sha1(b''.join(open(P(f), 'rb').read() for f in files)).hexdigest()[:10]
open(P('sw.js'), 'w').write(open(P('sw.template.js')).read().replace('__VERSION__', v).replace('__FILES__', json.dumps(['./'] + files)))
os.makedirs(P('download'), exist_ok=True)
with zipfile.ZipFile(P('download/roost-county.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files + songs + ['LICENSE.txt', 'THIRD_PARTY.txt', 'HOW TO PLAY.txt']: z.write(P(f), 'Roost County/' + f)
print('version', v, 'files', len(files), 'zip', os.path.getsize(P('download/roost-county.zip')))
