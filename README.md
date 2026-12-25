> [!WARNING]
> **Development has stopped.** This fork is no longer maintained. Use the original project instead.

# Trilium — Sage-Cat fork

## Original project

- Repository: [TriliumNext/Trilium](https://github.com/TriliumNext/Trilium)
- Base commit: [`d83d7151f1c6`](https://github.com/TriliumNext/Trilium/commit/d83d7151f1c6d4292be88d8d34008f409b252f7f) (2026-11-08, v0.107.0)

## Changes compared to the original

- **Ctrl+W closes a tab.** In the desktop app, Ctrl+W closes the current tab instead of the window.
- **Canvas.** A patched Excalidraw 0.18.1 with a custom tool order and panning with the right mouse button.
- **Desktop setup in `sage/`.** A dark theme, a script that applies the settings, an installer, and the `trilium-repo` launcher, which opens any repository's notes with these settings.
- **No CI.** The original's CI and bot configuration is removed, and GitHub Actions is disabled.
- **Size.** Without the CI removal, 12 files changed, about 740 lines added.

## Where to find the changes

- Branch `sage-desktop`: all changes, 7 commits from 2026-11-26 to 2026-11-28.
- Branch `fix/ctrl-w-close-tab`: the Ctrl+W change only.
- Branch `main`: the original project at [`06499994bd24`](https://github.com/TriliumNext/Trilium/commit/06499994bd24aea36b657db387b1a46e9ca11a2b) with this README.
- [Comparison with the base commit](https://github.com/Sage-Cat/Trilium/compare/d83d7151f1c6d4292be88d8d34008f409b252f7f...sage-desktop)
