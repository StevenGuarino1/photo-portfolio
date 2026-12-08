"""Apply Gemini SEARCH/REPLACE blocks from a saved reply to gallery-3d/src.

  python apply_sr.py <reply.md> [--dry] [--no-check]   (after writing, runs gallery-3d/check.py)

Blocks look like:  FILE: name.js  <<<<<<< SEARCH ... ======= ... >>>>>>> REPLACE
(possibly inside ``` fences). Exact match first, then a match ignoring leading/trailing
whitespace per line. Every block must match exactly once, or nothing is written.
"""
import re
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent / "gallery-3d" / "src"


def blocks(text):
    cur = None
    pat = re.compile(r"FILE:\s*`?([\w.-]+)`?|<<<<<<< SEARCH\n(.*?)\n=======\n(.*?)\n?>>>>>>> REPLACE", re.S)
    for m in pat.finditer(text):
        if m.group(1):
            cur = m.group(1)
        else:
            yield cur, m.group(2), m.group(3)


def find(hay, needle):
    i = hay.find(needle)
    if i >= 0 and hay.find(needle, i + 1) < 0:
        return i, i + len(needle), "exact"
    if i >= 0:
        return None, None, "matches more than once"
    # loose: compare line by line with stripped whitespace
    H, N = hay.split("\n"), [l.strip() for l in needle.strip("\n").split("\n")]
    hits = [k for k in range(len(H) - len(N) + 1) if all(H[k + j].strip() == N[j] for j in range(len(N)))]
    if len(hits) != 1:
        return None, None, f"{len(hits)} loose matches"
    k = hits[0]
    start = sum(len(l) + 1 for l in H[:k])
    end = start + sum(len(l) + 1 for l in H[k:k + len(N)]) - 1
    return start, end, "loose"


def main():
    text = Path(sys.argv[1]).read_text(encoding="utf-8").replace("\r\n", "\n")
    text = re.sub(r"^```\w*\n|^```\n", "", text, flags=re.M)
    files, ok = {}, True
    for n, (name, s, r) in enumerate(blocks(text), 1):
        p = SRC / name
        if name not in files:
            files[name] = p.read_text(encoding="utf-8-sig").replace("\r\n", "\n")
        a, b, how = find(files[name], s)
        print(f"{n:2} {name}: {how}  ({s.strip().splitlines()[0][:70] if s.strip() else ''})")
        if a is None:
            ok = False
            continue
        if how == "loose":  # keep the file's own indentation for the first line
            pass
        files[name] = files[name][:a] + r + files[name][b:]
    if not ok:
        print("NOT WRITTEN: some blocks failed")
        sys.exit(1)
    if "--dry" not in sys.argv:
        for name, body in files.items():
            (SRC / name).write_text(body, encoding="utf-8", newline="\n")
        print("written:", ", ".join(files))
        # (12-08, Steven) every install gets the speed check straight away: build, 70 s flight, compare to baseline
        if "--no-check" not in sys.argv:
            import subprocess
            chk = SRC.parent / "check.py"
            print("running the speed check (about 2 min)...")
            sys.exit(subprocess.run([sys.executable, "-I", str(chk)], cwd=str(SRC.parent)).returncode)


if __name__ == "__main__":
    main()
