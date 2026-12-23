#!/usr/bin/env python3
"""Public repository scan - blocks API keys, private keys, wallet keys and stray emails.

Safe to run locally or from CI; the private publish gate adds host, identity and
environment checks on top.

    python3 tools/scan.py            # scan the current checkout
    python3 tools/scan.py --root .   # scan any directory

Prints rule name and file path only; matched values are redacted. Exit 0 clean, 1 on a hit.
"""
from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path

PATTERNS = [
    ("private_key_block", rb"-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY-----"),
    ("secret_key_prefix", rb"sk-ant-[A-Za-z0-9_\-]{16,}|(?<![A-Za-z0-9])sk-[A-Za-z0-9_\-]{20,}"),
    ("github_token", rb"(?<![A-Za-z0-9])(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}"),
    ("cloud_access_key", rb"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b|\bAIza[0-9A-Za-z_\-]{30,}"),
    ("chat_or_payment_key", rb"\bxox[baprs]-[A-Za-z0-9\-]{10,}|\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}"),
    ("platform_token", rb"\bprj_[a-z0-9]{16,}\b|\bdpl_[A-Za-z0-9]{16,}\b|Bearer\s+[A-Za-z0-9._\-]{20,}"),
    ("jwt", rb"\beyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{5,}\b"),
    ("wallet_private_key", rb"\b0x[0-9a-fA-F]{64}\b"),
    ("wallet_address", rb"(?<![0-9a-fA-F])0x[0-9a-fA-F]{40}(?![0-9a-fA-F])"),
    ("db_url", rb"\b(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis)://[^\s\"']{5,}"),
    ("inline_secret_assignment",
     rb"(?i)\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|password|passwd|client[_-]?secret)"
     rb"[A-Za-z0-9_]*[\"']?\s*[:=]\s*[\"'][A-Za-z0-9_\-\.\+\/]{16,}[\"']"),
]
COMPILED = [(n, re.compile(rx)) for n, rx in PATTERNS]
EMAIL_RE = re.compile(rb"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
PRINTABLE = re.compile(rb"[\x20-\x7e\t\r\n]{5,}")
ALLOW_DOMAINS = ("thetapollinator.org", "users.noreply.github.com", "example.com", "example.org")
TEXT_EXTS = {".txt", ".md", ".json", ".py", ".js", ".ts", ".html", ".css", ".yml", ".yaml", ".toml",
             ".csv", ".svg", ".sh", ".c", ".h", ".cpp", ".go", ".rs", ".java"}
CAP = 48 * 1024 * 1024


def surface(path: Path, data: bytes) -> bytes:
    """Scan the file body for text files and only real metadata containers for binaries
    (PNG text chunks, WebP EXIF/XMP/ICC, MP4 moov boxes, GLB JSON chunk, JPEG APP segments).
    Compressed pixel and mesh payloads are skipped so random byte sequences never
    trip the email or key patterns."""
    ext = path.suffix.lower()
    if ext in TEXT_EXTS or path.name in (".gitignore", ".gitattributes"):
        return data
    out = []
    if ext == ".png":
        i = 8
        while i + 12 <= len(data):
            ln = int.from_bytes(data[i:i + 4], "big")
            typ = data[i + 4:i + 8]
            if typ in (b"tEXt", b"zTXt", b"iTXt", b"eXIf"):
                out.append(data[i + 8:i + 8 + min(ln, 65536)])
            if typ == b"IEND":
                break
            i += 12 + ln
    elif ext == ".webp":
        i = 12
        while i + 8 <= len(data):
            typ = data[i:i + 4]
            ln = int.from_bytes(data[i + 4:i + 8], "little")
            if typ in (b"EXIF", b"XMP ", b"ICCP"):
                out.append(data[i + 8:i + 8 + min(ln, 65536)])
            i += 8 + ln + (ln & 1)
    elif ext in (".mp4", ".mov", ".m4a"):
        idx = data.find(b"moov")
        if idx >= 4:
            ln = int.from_bytes(data[idx - 4:idx], "big")
            moov = data[idx - 4:idx - 4 + min(max(ln, 0), 4_000_000)]
            runs = PRINTABLE.findall(moov)
            if runs:
                out.append(b"\n".join(runs))
    elif ext == ".glb":
        if len(data) >= 20 and data[16:20] == b"JSON":
            ln = int.from_bytes(data[12:16], "little")
            out.append(data[20:20 + min(ln, 4_000_000)])
    elif ext in (".jpg", ".jpeg"):
        i = 2
        while i + 4 <= len(data) and data[i] == 0xFF:
            marker = data[i + 1]
            ln = int.from_bytes(data[i + 2:i + 4], "big")
            if 0xE0 <= marker <= 0xEF or marker == 0xFE:
                out.append(data[i + 4:i + 2 + ln])
            if marker == 0xDA:
                break
            i += 2 + ln
    else:
        runs = PRINTABLE.findall(data[:1_000_000])
        if runs:
            out.append(b"\n".join(runs))
    return b"\n".join(out)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    a = ap.parse_args(argv)
    root = Path(a.root).resolve()
    hits, scanned = 0, 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d != ".git"]
        for fn in sorted(filenames):
            full = Path(dirpath) / fn
            rel = full.relative_to(root).as_posix()
            try:
                data = full.read_bytes()
            except OSError:
                continue
            scanned += 1
            body = surface(full, data)
            for name, rx in COMPILED:
                if rx.search(body):
                    print(f"BLOCK {name} {rel}")
                    hits += 1
            for m in EMAIL_RE.finditer(body):
                dom = m.group(0).decode("ascii", "replace").lower().rsplit("@", 1)[-1]
                if not any(dom == d or dom.endswith("." + d) for d in ALLOW_DOMAINS):
                    print(f"BLOCK email_not_allowlisted {rel} (@{dom})")
                    hits += 1
                    break
    print(f"scan: {scanned} files, {hits} hit(s)")
    return 0 if hits == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
