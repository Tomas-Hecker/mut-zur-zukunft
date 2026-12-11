#!/usr/bin/env python3
"""Verlinkt die Seite idee/ (Die Idee hinter dem Buch) im Online-Buch und auf der Startseite.
Laeuft nach buch-auf-einer-seite.py, weil buch-bauen.py das Inhaltsverzeichnis neu schreibt. Mehrfach ausfuehrbar."""
import pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent
def ein(datei, anker, neu, marke):
    p = R / datei; s = p.read_text()
    if marke in s: return
    if anker not in s: sys.exit(f"Anker fehlt in {datei}: {anker[:60]}")
    p.write_text(s.replace(anker, anker + neu, 1)); print("verlinkt:", datei)
ein("buch/index.html",
    '<span class="tt">Das Buch auf einer Seite</span></a></summary></details></li>',
    '<li class="kap"><details><summary><a href="../idee/"><span class="no"></span><span class="tt">Die Idee hinter dem Buch: weit denken lohnt sich</span></a></summary></details></li>',
    'href="../idee/"')
ein("index.html",
    '<li><b>·</b><a href="buch/das-buch-auf-einer-seite.html">Das Buch auf einer Seite</a></li>',
    '\n<li><b>·</b><a href="idee/">Die Idee hinter dem Buch: weit denken lohnt sich</a></li>',
    'href="idee/">Die Idee')
ein("index.html",
    'ganze Buch auf einer Seite</a>, auch als Blatt A4 quer.',
    ' Welche Haltung hinter allem steht, zeigt die Seite <a href="idee/">Die Idee hinter dem Buch</a>, mit einer Simulation zum Ausprobieren.',
    'Welche Haltung hinter allem steht')
