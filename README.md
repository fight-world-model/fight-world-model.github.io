# Fight World Model — public website

Production: https://fight-world-model.github.io/

The approved public-v2 shell opens at the site root. The reader and UI modules remain under `public-pilot/`. Assets are regular files; no filesystem symlinks are needed for hosting.

## Run and rebuild

- Serve the repository root: `python3 -m http.server 8140`.
- Open http://127.0.0.1:8140/.
- Rebuild the research reader: `python3 public-pilot/build-reader.py`.
- Sync the root entry after shell HTML changes: `python3 scripts/sync-entry.py`.
- Reader source: `source/reader-source.html`.

The default menu uses the V38 title/glass transition and fixed half-lift artwork. Pose experiment controls are excluded. The short intro and all replay assets are included locally. Full original demo films are independent assets in the `v2-media` GitHub Release; the player uses `demo-opening.mp4`, including the opening 3D-game montage (02:04).

## Publishing and rollback

GitHub Pages publishes the repository's main branch. Develop/review on `public-v2`, then merge a reviewed pull request into main. Confirm the Pages deployment and live video playback after merging.

The pre-migration production version is tagged `before-public-v2-20261202` (commit `17ecf1a511baba75fde75b7d99a5b93969ba11b5`). Revert the migration merge through a new commit/PR to restore it; no force push is needed. Retain the media release so historic versions keep working.

Source snapshot: `KazProduction/FightWorldModel-demo` commit `4183299`.
