"""Run one Gemini round through the API instead of the AI Studio chat (Steven, 2026-12-06).

  python -I gemini_round.py --test                       # 1 tiny call: checks the key + model
  python -I gemini_round.py round9/PROMPT.md --files ../gallery-3d/src/33t-towers.js ../gallery-3d/src/33g-skycity-gemini.js

Sends the prompt + files (as text, like the .js.txt attachments), saves every reply turn to
<prompt dir>/reply-api/turnN.md, and if the reply is cut off (output limit) it asks Gemini to
continue in small blocks until it writes "END OF ROUND" (max --turns). Then it joins the turns
into reply.md and dry-runs apply_sr.py on it. Nothing is applied to the source files.

Key: the GEMINI_API_KEY environment variable (set it yourself; it is never printed or saved here).
No extra packages: plain urllib.
"""
import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
CONTINUE = ("You were cut off at the output limit. Do not resend anything that arrived complete. "
            "If you were inside a SEARCH/REPLACE block, resend that whole block, then everything after it. "
            "Use many SMALL blocks (each SEARCH only a few lines, just enough to be unique; never re-quote "
            "large unchanged code). If you run long again, stop at a block boundary and write CONTINUED. "
            "Finish with the summary and the END OF ROUND line.")


PARTIAL = None  # file the streamed reply is written to as it arrives


def stream(r):
    """Read a streamGenerateContent?alt=sse response; return it shaped like a generateContent reply.
    The text is saved to PARTIAL as it arrives, so a dropped connection keeps what came."""
    text, fin, usage, f = [], "?", {}, open(PARTIAL, "w", encoding="utf-8") if PARTIAL else None
    try:
        for raw in r:
            line = raw.decode("utf-8", errors="replace").strip()
            if not line.startswith("data:"):
                continue
            chunk = json.loads(line[5:])
            if PARTIAL:  # keep Google's last message: says why a reply ended (finishReason / promptFeedback)
                Path(str(PARTIAL) + ".last.json").write_text(json.dumps(
                    {k: v for k, v in chunk.items() if k != "candidates"} | {"candidate0": {
                        k: v for k, v in ((chunk.get("candidates") or [{}])[0]).items() if k != "content"}}),
                    encoding="utf-8")
            if "error" in chunk:  # Google sends "503 high demand" INSIDE the stream (rounds 15-19 empties)
                print(f"  stream error from Google: {chunk['error'].get('code')} {chunk['error'].get('status')}")
                fin = "ERROR"
                time.sleep(30)    # give it a moment before the next try / continue
                break
            usage = chunk.get("usageMetadata", usage)
            cand = (chunk.get("candidates") or [{}])[0]
            fin = cand.get("finishReason", fin)
            for p in cand.get("content", {}).get("parts", []):
                if p.get("text") and not p.get("thought"):
                    text.append(p["text"])
                    if f:
                        f.write(p["text"]); f.flush()
    except (TimeoutError, OSError) as e:  # dropped mid-reply: keep what came, let main() ask to continue
        print(f"  stream dropped ({e}); keeping {sum(map(len, text)):,} chars")
        fin = "DROPPED"
    finally:
        if f:
            f.close()
    full = "".join(text)
    return {"candidates": [{"content": {"role": "model", "parts": [{"text": full}]}, "finishReason": fin}],
            "usageMetadata": usage}


def call(model, key, contents, max_out, thinking):
    body = {"contents": contents, "generationConfig": {"maxOutputTokens": max_out}}
    if thinking:
        body["generationConfig"]["thinkingConfig"] = {"thinkingLevel": thinking, "includeThoughts": True}  # thought chunks keep the stream alive
    url = API.format(model=model).replace(":generateContent", ":streamGenerateContent") + "?alt=sse"
    req = urllib.request.Request(url, data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "x-goog-api-key": key})
    for attempt in range(4):
        try:
            # timeout = longest silence allowed between chunks (thinking can be quiet for a long time)
            with urllib.request.urlopen(req, timeout=1500) as r:
                return stream(r)
        except TimeoutError:
            sys.exit("no response at all within 25 min (timed out before any data)")
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:800]
            if e.code == 400 and thinking and "thinking" in msg.lower():
                print("  (model rejected thinkingLevel; retrying without it)")
                return call(model, key, contents, max_out, None)
            if e.code == 400 and "maxoutputtokens" in msg.lower().replace("_", "") and max_out > 8192:
                print(f"  (maxOutputTokens {max_out} too high; trying {max_out // 2})")
                return call(model, key, contents, max_out // 2, thinking)
            if e.code in (429, 500, 503) and attempt < 3:
                wait = 30 * (attempt + 1)
                print(f"  HTTP {e.code}, retrying in {wait} s: {msg[:200]}")
                time.sleep(wait)
                continue
            sys.exit(f"HTTP {e.code}: {msg}")
        except urllib.error.URLError as e:
            if attempt < 3:
                time.sleep(20)
                continue
            sys.exit(f"network error: {e}")


def reply_text(resp):
    cand = (resp.get("candidates") or [{}])[0]
    parts = cand.get("content", {}).get("parts", [])
    text = "".join(p.get("text", "") for p in parts if not p.get("thought"))
    return text, cand.get("finishReason", "?"), cand.get("content", {"role": "model", "parts": [{"text": text}]})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt", nargs="?", help="prompt .md file")
    ap.add_argument("--files", nargs="*", default=[], help="source files to attach (sent as text)")
    ap.add_argument("--model", default="gemini-4-neon")
    ap.add_argument("--max-out", type=int, default=65536)
    ap.add_argument("--thinking", default="high", help="thinkingLevel (high/low, or '' to omit)")
    ap.add_argument("--turns", type=int, default=6, help="max reply turns (1 + continues)")
    ap.add_argument("--out", help="reply folder (default: <prompt dir>/reply-api)")
    ap.add_argument("--max-tokens", type=int, default=1000000,
                    help="spend cap: stop before another continue once in+out+thinking tokens pass this")
    ap.add_argument("--test", action="store_true", help="one tiny call to check key and model")
    ap.add_argument("--foundation", action="store_true",
                    help="put FOUNDATION.md (city v2 locked rules) in front of the prompt; use for every city v2 round")
    a = ap.parse_args()

    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key and os.name == "nt":  # set with SetEnvironmentVariable(..., "User") after this app started
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as k:
                key = str(winreg.QueryValueEx(k, "GEMINI_API_KEY")[0]).strip()
        except OSError:
            pass
    if not key:
        sys.exit("GEMINI_API_KEY is not set. Make a key at aistudio.google.com/apikey, then in PowerShell:\n"
                 '  [Environment]::SetEnvironmentVariable("GEMINI_API_KEY", "<your key>", "User")\n'
                 "and open a new terminal.")

    if a.test:
        resp = call(a.model, key, [{"role": "user", "parts": [{"text": "Reply with just: OK"}]}], 1024, None)
        text, fin, _ = reply_text(resp)
        print(f"model {a.model}: {text.strip()!r} (finish {fin}); usage {resp.get('usageMetadata', {})}")
        return
    if not a.prompt:
        ap.error("give a prompt file (or --test)")

    prompt = Path(a.prompt)
    out = Path(a.out) if a.out else prompt.parent / "reply-api"
    out.mkdir(parents=True, exist_ok=True)
    text = prompt.read_text(encoding="utf-8")
    if a.foundation:
        text = (HERE / "FOUNDATION.md").read_text(encoding="utf-8") + "\n\n---\n\n# THIS ROUND\n\n" + text
    parts = [{"text": text}]
    for f in a.files:
        p = Path(f)
        parts.append({"text": f"\n\n===== ATTACHED FILE: {p.name} =====\n{p.read_text(encoding='utf-8')}\n===== END OF {p.name} ====="})
    contents = [{"role": "user", "parts": parts}]

    texts, used = [], {"in": 0, "out": 0, "thoughts": 0}
    for n in range(1, a.turns + 1):
        t0 = time.time()
        print(f"turn {n}: waiting for {a.model} ...", flush=True)
        global PARTIAL
        PARTIAL = out / f"turn{n}.partial.md"
        resp = call(a.model, key, contents, a.max_out, a.thinking or None)
        text, fin, content = reply_text(resp)
        u = resp.get("usageMetadata", {})
        used["in"] += u.get("promptTokenCount", 0)
        used["out"] += u.get("candidatesTokenCount", 0)
        used["thoughts"] += u.get("thoughtsTokenCount", 0)
        (out / f"turn{n}.md").write_text(text, encoding="utf-8")
        print(f"  {len(text):,} chars, finish {fin}, {time.time() - t0:.0f} s -> {out / f'turn{n}.md'}"
              f"  (this turn: in {u.get('promptTokenCount', 0):,}, out {u.get('candidatesTokenCount', 0):,},"
              f" thinking {u.get('thoughtsTokenCount', 0):,})", flush=True)
        if not text.strip():
            # An empty turn: never answer it with "continue" (rounds 15 and 17 wasted turns that way).
            # Re-send the same request; give up after 2 empty turns in a row.
            empties = globals().get("_empties", 0) + 1
            globals()["_empties"] = empties
            if empties >= 2:
                print("!! two empty turns in a row; stopping (try again later or with --thinking low)")
                break
            print("  empty turn: re-sending the same request (not 'continue')")
            continue
        globals()["_empties"] = 0
        texts.append(text)
        done = "END OF ROUND" in text and "CONTINUED" not in text[-200:]
        if done or (fin == "STOP" and "CONTINUED" not in text[-200:]):
            break
        spent = used["in"] + used["out"] + used["thoughts"]
        if spent > a.max_tokens:
            print(f"!! spend cap: {spent:,} tokens > --max-tokens {a.max_tokens:,}; not continuing")
            break
        contents += [content, {"role": "user", "parts": [{"text": CONTINUE}]}]
    else:
        print(f"!! stopped after {a.turns} turns without END OF ROUND")

    # a cut-off turn may end inside a block: keep earlier turns only up to their last complete
    # block, or the half block glues onto the next turn's first block (round 10 bug)
    trimmed = [t[: t.rfind(">>>>>>> REPLACE") + 15] if i < len(texts) - 1 and ">>>>>>> REPLACE" in t else t
               for i, t in enumerate(texts)]
    joined = "\n\n".join(trimmed)
    (out / "reply.md").write_text(joined, encoding="utf-8")
    print(f"tokens: in {used['in']:,}, out {used['out']:,}, thinking {used['thoughts']:,}")
    print(f"joined -> {out / 'reply.md'}; dry run:")
    subprocess.run([sys.executable, "-I", str(HERE / "apply_sr.py"), str(out / "reply.md"), "--dry"])


if __name__ == "__main__":
    main()
