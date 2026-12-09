"""Install a Gemini crown-kit reply in one go, then take the shots (Steven runs this himself to save Claude usage).

  python -I crown-lab/install_round.py for-gemini/round41-spine-liftcore/REPLY.md        (from photo-portfolio)
  add --dry to only test that every block fits.

Reply formats understood:
  NEWFILE: path    then one fenced block holding the WHOLE file (new game file, or a full replacement).
  FUNCTION: name   then a ```js fence holding the WHOLE new `function name(...) {...}` -> replaces that function
                   inside crown-lab/crown-kit.js (or appends it before `function update(` if it is new).
  FILE: crown-lab/x  then <<<<<<< SEARCH / ======= / >>>>>>> REPLACE blocks (exact, then ignoring line-end spaces).
All or nothing: if any block fails, nothing is written. Then: node --check, shots.py, summary.
"""
import re, sys, subprocess, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KIT = 'crown-lab/crown-kit.js'


def find_function(src, name):
    m = re.search(r'^([ \t]*)function ' + re.escape(name) + r'\s*\(', src, re.M)
    if not m:
        return None
    i = src.index('{', m.end())
    depth, j = 0, i
    while j < len(src):
        c = src[j]
        if c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return m.start(), j + 1
        j += 1
    return None


def main():
    reply = Path(sys.argv[1]).read_text(encoding='utf-8')
    dry = '--dry' in sys.argv
    if 'END OF ROUND' not in reply:
        print('Reply is CUT OFF (no "END OF ROUND" line). In the same Gemini chat say:')
        print('  "You were cut off. Continue exactly where you stopped, starting with the unfinished block in full."')
        print('Paste the continuation at the END of REPLY.md (Notepad), save, and run this again. Nothing was changed.')
        sys.exit(1)
    files, errors, done = {}, [], []

    def get(rel):
        if rel not in files:
            files[rel] = (ROOT / rel).read_text(encoding='utf-8')
        return files[rel]

    for m in re.finditer(r'^FUNCTION:\s*`?(\w+)`?\s*\n```(?:js|javascript)?\n(.*?)\n```', reply, re.M | re.S):
        name, body = m.group(1), m.group(2).rstrip()
        src = get(KIT)
        span = find_function(src, name)
        if span:
            files[KIT] = src[:span[0]] + body.lstrip('\n') + src[span[1]:]
            done.append(f'function {name} replaced')
        else:
            k = src.find('  function update(')
            if k < 0:
                errors.append(f'function {name}: not found and no update() to insert before'); continue
            files[KIT] = src[:k] + body + '\n\n' + src[k:]
            done.append(f'function {name} added')

    for m in re.finditer(r'^NEWFILE:\s*`?([\w./-]+)`?\s*\n```\w*\n(.*?)\n```', reply, re.M | re.S):
        files[m.group(1)] = m.group(2).rstrip() + '\n'
        done.append(f'{m.group(1)}: new/whole file')

    cur = None
    for m in re.finditer(r'^FILE:\s*`?([\w./-]+)`?|<<<<<<< SEARCH\n(.*?)\n=======\n(.*?)\n?>>>>>>> REPLACE', reply, re.M | re.S):
        if m.group(1):
            cur = m.group(1); continue
        if not cur:
            errors.append('SEARCH block before any FILE: line'); continue
        old, new = m.group(2), m.group(3)
        src = get(cur)
        if src.count(old) == 1:
            files[cur] = src.replace(old, new); done.append(f'{cur}: block ok'); continue
        norm = lambda s: '\n'.join(l.rstrip() for l in s.split('\n'))
        ns, no = norm(src), norm(old)
        if ns.count(no) == 1:
            files[cur] = ns.replace(no, new); done.append(f'{cur}: block ok (spaces)'); continue
        errors.append(f'{cur}: block not found exactly once: {old.strip().splitlines()[0][:70]!r}')

    for d in done: print(' ', d)
    if errors:
        print('FAILED, nothing written:'); [print('  -', e) for e in errors]; sys.exit(1)
    if not done:
        print('FAILED: no FUNCTION or SEARCH blocks found in the reply'); sys.exit(1)
    if dry:
        print('DRY RUN OK'); return
    for rel, text in files.items():
        p = ROOT / rel
        if p.exists():
            shutil.copy(p, str(p) + '.bak')
        p.write_text(text, encoding='utf-8', newline='\n')
    chk = subprocess.run(['node', '--check', str(ROOT / KIT)], capture_output=True, text=True)
    if chk.returncode:
        print('SYNTAX ERROR, restoring the old files:\n' + chk.stderr[-800:])
        for rel in files: shutil.copy(str(ROOT / rel) + '.bak', ROOT / rel)
        sys.exit(1)
    if any(rel.startswith('gallery-3d/') for rel in files):
        print('Game files changed: building the game (python -I build.py --test)...')
        b = subprocess.run([sys.executable, '-I', 'build.py', '--test'], cwd=ROOT / 'gallery-3d', capture_output=True, text=True)
        print((b.stdout + b.stderr)[-600:])
        print('Built. Open the game, fly to the city centre, and paste Claude these lines + a screenshot or two.')
        return
    print('Installed. Taking shots (about 5 minutes; keep games closed)...')
    out = Path(sys.argv[1]).resolve().parent / 'shots'
    subprocess.run([sys.executable, '-I', str(ROOT / 'crown-lab' / 'shots.py'), str(out)], cwd=ROOT)
    review_sheet(out)
    print(f'\nShots in {out}\nPaste Claude the lines above (budgets / report / errors / 4K). Review picture: {out / "REVIEW.png"}')


def review_sheet(out, names=None):
    """One picture for review: the shots this round cares about (set REVIEW in the round folder's PROMPT? no: list here)."""
    try:
        from PIL import Image
    except ImportError:
        print('(no PIL: skipped REVIEW.png)'); return
    names = names or ['spine-1-focus', 'spine-3-night', 'spine-hub-day', 'spine-hub-night',
                      'lattice-1-focus', 'lattice-2-street', 'skygarden-day', 'skygarden-night', '00-sky']
    ims = [Image.open(out / f'{n}.png') for n in names if (out / f'{n}.png').exists()]
    if not ims: return
    w, h = 800, 450
    cols = 3; rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (w * cols, h * rows), 'white')
    for i, im in enumerate(ims):
        sheet.paste(im.convert('RGB').resize((w, h)), ((i % cols) * w, (i // cols) * h))
    sheet.save(out / 'REVIEW.png')


main()
