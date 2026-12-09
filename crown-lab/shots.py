"""Fixed-camera shots of every crown building (sky, focus, street, night) + a 4K speed reading.
Run from photo-portfolio with the local server on :8000:  python crown-lab/shots.py OUT_DIR"""
import sys, time, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'gallery-3d'))
from cdp import Page

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
NAMES = [('1.', 'control'), ('2.', 'council'), ('3.', 'lifthub'), ('4.', 'hospital'), ('8.', 'midrise'),
         ('7.', 'bridge'), ('6a', 'needle'), ('6b', 'lattice'), ('6c', 'stack'), ('5.', 'spine')]

EXTRAS = [('btn-hub', 'spine-hub'), ('btn-skygarden', 'skygarden')]  # optional lab buttons (round 41+)

def extras(p, click, tag):
    for bid, name in EXTRAS:
        if p.eval(f'!!document.getElementById("{bid}")'):
            click(f'document.getElementById("{bid}")'); time.sleep(4); p.shot(f'{OUT}/{name}-{tag}.png')

def run(w, h, shots=True):
    p = Page(w, h)
    p.goto(f'http://localhost:8000/crown-lab/index.html?t={int(time.time())}', wait=9)
    click = lambda js: p.eval(js + '.click()')
    focus = lambda l: click(f'[...document.querySelectorAll("#focus-buttons button")].find(b=>b.textContent.startsWith({l!r}))')
    out = {}
    if shots:
        click('document.getElementById("btn-sky")'); time.sleep(4); p.shot(f'{OUT}/00-sky.png')
        for key, name in NAMES:
            focus(key); time.sleep(3.5); p.shot(f'{OUT}/{name}-1-focus.png')
            click('document.getElementById("btn-eye")'); time.sleep(3.5); p.shot(f'{OUT}/{name}-2-street.png')
        extras(p, click, 'day')
        click('document.getElementById("btn-night")'); time.sleep(4)
        extras(p, click, 'night')
        for key, name in NAMES:
            focus(key); time.sleep(3); p.shot(f'{OUT}/{name}-3-night.png')
    else:
        click('document.getElementById("btn-sky")'); time.sleep(6)
    out['perf'] = p.eval('document.getElementById("perf-panel").innerText').replace('\n', ' | ')
    out['report'] = p.eval('JSON.stringify(window.kit && window.kit.report ? window.kit.report() : null)')
    out['budget'] = p.eval("""(()=>{const k=window.kit; if(!k||!window.__entries) return 'no entry list';
      return window.__entries.map(e=>{const s=e.stats, big=/Spine/.test(e.label);
        const nb=big?40000:25000, fb=big?3000:2000, bad=(s.tris>nb||s.drawCalls>(big?7:6)||s.farTris>fb||s.farDrawCalls>(big?3:2));
        return (bad?'OVER ':'ok   ')+e.label+': near '+s.tris+'/'+s.drawCalls+'dc, far '+s.farTris+'/'+s.farDrawCalls+'dc';}).join(' || ')})()""")
    out['errors'] = p.console_errors()
    p.close()
    return out

r = run(1600, 900)
print('shots:', r['perf']); print('budgets:'); print(str(r['budget']).replace(' || ', chr(10))); print('report:', r['report']); print('errors:', r['errors'] or 'none')
k = run(3840, 2160, shots=False)
print('4K:', k['perf'])
