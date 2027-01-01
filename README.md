# Roost County

A free 3D off-road racing and freestyle game that runs in the browser and installs for offline play.

Play it: https://frosthanzo.github.io/roost-county/

Created by Matthew Dornick. © 2026 Matthew Dornick. All rights reserved.
This repository is public so the game can be hosted; that does not grant a license to copy or reuse the work. See LICENSE.txt and THIRD_PARTY.txt.

## Updating
After changing any file, run `python3 build.py` so installed copies pick up the update, then commit and push.

## Places to ride
6 stadium tracks, 10 outdoor nationals, 3 short tracks, 3 supermoto tracks (half pavement), 4 hill climbs, 6 gate-to-gate races, 6 open freestyle maps and 5 stunt arenas.
Open class mixes every kind of machine in one race. Hold B (X / Square on a controller) to look back.

## Challenges
Target runs, target battles against seven rivals, called stunts, bowling, and one-on-one races against a trophy truck, a big truck, a biplane and a helicopter. Bronze, silver and gold medals. Jump landings used by the targets are measured in `extras.js` (`LANDS`); measure again if you move a jump.

## Rider and two players
Name, number and colors for every part of the rider and machine. Two players share the screen in any single event, on two controllers, one controller and the keyboard, or one keyboard.

## Season, Career, Store
Five championship seasons with points after every round, a 12-round career, and a store for machines and kits. Tricks and race finishes in any event earn store points.

## Windows app
Every push that changes the game makes GitHub build `Roost-County-Setup.exe` (see `desktop/` and `.github/workflows/windows-app.yml`) and put it in Releases. Installed copies update themselves.
Download: https://github.com/FrostHanzo/roost-county/releases/latest
