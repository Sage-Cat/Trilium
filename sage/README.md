# Sage desktop setup

The desktop app of this checkout, with the Sage Dark theme and the VS Code panel keys, opened on
the notes of any Git repository.

```sh
sage/install            # build the desktop app and install it
sage/install --no-build # install the last build
trilium-repo [dir]      # open the notes of the repository that holds dir
```

`install` packages the app into `~/.local/opt/trilium`, where the menu entry and
`~/.local/bin/trilium` point, and keeps the previous app as `trilium.previous`. It links
`trilium-repo` into `~/.local/bin`. Electron starts only with a root-owned setuid
`chrome-sandbox`, so the install links Chrome's `/opt/google/chrome/chrome-sandbox`.

`trilium-repo` keeps the database, the Electron profile, the port and the logs in
`<repo>/.trilium/` and adds it to `.git/info/exclude`. Each repository gets its own port from
37861 up, recorded in `~/.local/state/trilium-repo/ports`, so several repositories can be open at
once. Before each start it applies `settings.json` with `apply-settings.mjs`. When the app
already runs on that repository, it only brings up its window.

`settings.json` names the theme note, its labels and the options; `sage-dark.css` is the theme.
The settings script migrates a database of an older schema and refuses a newer one. With
`TRILIUM_PINNED_SCHEMA=1` it refuses any other schema, so a pinned web image keeps working on a
shared database. A database created outside Electron also gets the desktop tab keys.

The Excalidraw changes (tool order, right-button pan, no canvas menu, pen streamline) are in the
Excalidraw patch; see section 9 of `.claude/skills/patching-excalidraw/references/hunks.md`.

Settings: `TRILIUM_BIN` (the app), `TRILIUM_NODE` (Node.js 22+, default `/snap/bin/node`),
`TRILIUM_ELECTRON_FLAGS` (default `--ozone-platform=wayland`).
