#!/usr/bin/env bash
cd "$(dirname "$0")"
python3 -m pip install --quiet --disable-pip-version-check playwright
python3 wafir_pc.py "$@"
