# Roost County

A free 3D off-road racing and freestyle game that runs in the browser and installs for offline play.

Play it: https://frosthanzo.github.io/roost-county/

Created by Matthew Dornick. © 2026 Matthew Dornick. All rights reserved.
This repository is public so the game can be hosted; that does not grant a license to copy or reuse the work. See LICENSE.txt and THIRD_PARTY.txt.

## Updating
After changing any file, run `python3 build.py` so installed copies pick up the update, then commit and push.

## Windows app
Every push that changes the game makes GitHub build `Roost-County-Setup.exe` (see `desktop/` and `.github/workflows/windows-app.yml`) and put it in Releases. Installed copies update themselves.
Download: https://github.com/FrostHanzo/roost-county/releases/latest
