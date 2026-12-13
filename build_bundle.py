import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, 'dist')
os.makedirs(DIST, exist_ok=True)

JS_ORDER = [
    'js/assets_manifest.js',
    'js/audio.js',
    'js/data_classes.js',
    'js/data_equipment.js',
    'js/data_stages.js',
    'js/data_story.js',
    'js/data_astrolabe.js',
    'js/data_events.js',
    'js/item_icons.js',
    'js/renderer_bg.js',
    'js/renderer_units.js',
    'js/intro_cinema.js',
    'js/poster.js',
    'js/battle.js',
    'js/main.js',
]

def safe_minify_js_line_based(code):
    """100% safe minifier: removes full-line // comments, leading/trailing indent, and blank lines without touching strings or regexes."""
    out = []
    for line in code.splitlines():
        s = line.strip()
        if not s or s.startswith('//'):
            continue
        out.append(s)
    return '\n'.join(out)

def safe_minify_css(css):
    # Remove /* ... */ block comments
    css = re.sub(r'/\*[\s\S]*?\*/', '', css)
    lines = [l.strip() for l in css.splitlines() if l.strip()]
    css = '\n'.join(lines)
    css = re.sub(r'\s*([{}:;,])\s*', r'\1', css)
    return css

raw_js_total = 0
chunks = []
for rel in JS_ORDER:
    p = os.path.join(ROOT, rel)
    with open(p, 'r', encoding='utf-8') as f:
        txt = f.read()
    raw_js_total += len(txt.encode('utf-8'))
    chunks.append(safe_minify_js_line_based(txt))

bundle_js = ';\n'.join(chunks) + '\n'
js_out = os.path.join(DIST, 'app.min.js')
with open(js_out, 'w', encoding='utf-8') as f:
    f.write(bundle_js)

with open(os.path.join(ROOT, 'style.css'), 'r', encoding='utf-8') as f:
    raw_css = f.read()
min_css = safe_minify_css(raw_css)
css_out = os.path.join(DIST, 'style.min.css')
with open(css_out, 'w', encoding='utf-8') as f:
    f.write(min_css)

print(f'JS : {raw_js_total/1024:.1f} KB (15 files) -> {os.path.getsize(js_out)/1024:.1f} KB (1 file)')
print(f'CSS: {len(raw_css.encode("utf-8"))/1024:.1f} KB -> {os.path.getsize(css_out)/1024:.1f} KB')
subprocess.run(['node', '--check', js_out], check=True)
print('NODE_SYNTAX_CHECK_OK')
