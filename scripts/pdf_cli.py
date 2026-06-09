#!/usr/bin/env python3
"""Genera PDF ARM desde JSON en stdin. Uso: echo '{...}' | python scripts/pdf_cli.py"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from utils.pdf_arm import generar_documento  # noqa: E402


def main():
    payload = json.load(sys.stdin)
    etapa = int(payload["etapa"])
    evento = payload["evento"]
    items = payload.get("items", [])
    cotizaciones = payload.get("cotizaciones", [])
    params = payload.get("parametros", {})
    extra = payload.get("extra", "")
    fname, pdf = generar_documento(etapa, evento, items, cotizaciones, params, extra)
    out = {"filename": fname, "pdf_b64": __import__("base64").b64encode(pdf).decode("ascii")}
    json.dump(out, sys.stdout)


if __name__ == "__main__":
    main()
