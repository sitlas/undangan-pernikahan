#!/usr/bin/env python3
"""Validasi docs/matriks/matriks-fitur.json dan tulis meta dari git (ADR-006 K6).

  python3 tools/matriks.py           # validasi + perbarui meta (gitRev, gitSubject, lastSyncAt)
  python3 tools/matriks.py --check   # validasi saja (dipakai CI)
"""
import json, pathlib, re, subprocess, sys
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATH = ROOT / "docs" / "matriks" / "matriks-fitur.json"
LAYERS = ["desain", "api", "fe", "be", "uji", "prod"]
STATUS = {"done", "partial", "todo", "blocked", "na"}
TAHAP = {"Jalan", "Sebagian", "Mesin", "Belum", "Gugur"}
KEPUTUSAN = {"terbuka", "terjawab", "gugur"}
FIELDS = ["id", "modul", "modulOrder", "order", "tahap", "fitur", "kriteria", "batas",
          "rute", "ref", "angka", "status", "pic", "catatan", "updatedAt"]


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()


def validate(d):
    err = []
    adrs = {m.group(1) for p in (ROOT / "docs" / "adr").glob("ADR-*.md")
            if (m := re.match(r"(ADR-\d{3})", p.name))}
    seen = set()
    for r in d.get("rows", []):
        rid = r.get("id", "?")
        for f in FIELDS:
            if f not in r:
                err.append(f"{rid}: field '{f}' tidak ada")
        if rid in seen:
            err.append(f"{rid}: id dobel")
        seen.add(rid)
        if r.get("tahap") not in TAHAP:
            err.append(f"{rid}: tahap '{r.get('tahap')}' tidak dikenal")
        st = r.get("status", {})
        for k in LAYERS:
            if st.get(k) not in STATUS:
                err.append(f"{rid}: status {k}='{st.get(k)}' tidak dikenal")
        for ref in re.findall(r"ADR-\d{3}", r.get("ref", "")):
            if ref not in adrs:
                err.append(f"{rid}: {ref} dirujuk tapi berkasnya tidak ada di docs/adr")
        if st.get("prod") == "done" and "belum terkonfirmasi" in r.get("catatan", ""):
            err.append(f"{rid}: prod=done tapi catatan masih 'deploy belum terkonfirmasi' (ADR-006 K5)")
    for k in d.get("keputusan", []):
        if k.get("status") not in KEPUTUSAN:
            err.append(f"keputusan {k.get('id')}: status '{k.get('status')}' tidak dikenal")
    return err


def main():
    d = json.loads(PATH.read_text(encoding="utf-8"))
    err = validate(d)
    if err:
        print("Matriks tidak valid:\n  " + "\n  ".join(err))
        sys.exit(1)
    n = len(d["rows"])
    if "--check" in sys.argv:
        print(f"Matriks valid: {n} fitur, {len(d.get('keputusan', []))} keputusan.")
        return
    meta = d.setdefault("meta", {})
    try:
        meta["gitRev"] = git("rev-parse", "--short=8", "HEAD")
        meta["gitSubject"] = git("log", "-1", "--format=%s")
    except subprocess.CalledProcessError:
        pass
    meta["lastSyncAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    PATH.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Matriks valid: {n} fitur. meta diperbarui ke {meta.get('gitRev')}.")


if __name__ == "__main__":
    main()
