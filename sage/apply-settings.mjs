// Applies the Sage settings (settings.json) to the Trilium database in TRILIUM_DATA_DIR, and creates
// the database first when there is none. No Trilium instance may use the database meanwhile.
// Run it with this checkout's tsx: node --import <checkout>/node_modules/tsx/dist/loader.mjs apply-settings.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = dirname(here);
const load = (path) => import(pathToFileURL(join(source, path)).href);
const settings = JSON.parse(readFileSync(join(here, "settings.json"), "utf8"));
const dataDir = process.env.TRILIUM_DATA_DIR;
assert.ok(dataDir, "Set TRILIUM_DATA_DIR to the data directory");
const isNew = !existsSync(join(dataDir, "document.db"));
process.env.TRILIUM_RESOURCE_DIR = join(source, "apps/server/src");
process.env.TRILIUM_ENV = "production";

// A database of an older schema is migrated, as the app would do, and one of a newer schema stays
// untouched. TRILIUM_PINNED_SCHEMA=1 keeps any other schema untouched: a Trilium of a fixed version,
// such as a pinned web image, could no longer open a migrated database.
if (!isNew) {
    const { getMaxMigrationVersion } = await load("packages/trilium-core/src/migrations/migrations.ts");
    const Database = createRequire(join(source, "package.json"))("better-sqlite3");
    const db = new Database(join(dataDir, "document.db"), { readonly: true, fileMustExist: true });
    const version = Number(db.prepare("SELECT value FROM options WHERE name = 'dbVersion'").pluck().get());
    db.close();
    const latest = getMaxMigrationVersion();
    assert.ok(process.env.TRILIUM_PINNED_SCHEMA === "1" ? version === latest : version <= latest,
        `The database has schema ${version} and ${source} has ${latest}; open it with the Trilium of its schema`);
}

const { initializeServerCore } = await load("apps/server/src/core_init.ts");
const core = await load("packages/trilium-core/src/index.ts");
const { default: becca } = await load("packages/trilium-core/src/becca/becca.ts");

// The desktop app gives some options desktop defaults, such as Ctrl+T or Ctrl+F; outside Electron
// they stay empty. Pretending to be the desktop app gives a new database the same defaults.
async function asDesktop(action) {
    const platform = core.getPlatform();
    const wasElectron = platform.isElectron;
    Object.defineProperty(platform, "isElectron", { value: true, configurable: true, writable: true });
    try {
        return await action();
    } finally {
        platform.isElectron = wasElectron;
    }
}

await initializeServerCore();
const changes = await core.getContext().init(async () => {
    if (isNew) {
        await asDesktop(() => core.sql_init.createInitialDatabase(true));
    }
    await core.sql_init.dbReady;
    await core.becca_loader.beccaLoaded;
    const changed = isNew ? [ "document.db" ] : [];

    const { noteId, title, file, labels } = settings.theme;
    const css = readFileSync(join(here, file), "utf8");
    let theme = becca.getNote(noteId);
    if (!theme) {
        theme = core.note_service.createNewNote({
            noteId, parentNoteId: "root", title, type: "code", mime: "text/css", content: css
        }).note;
        changed.push(noteId);
    } else if (theme.getContent().toString() !== css) {
        assert.equal(theme.type, "code", `${noteId} is no longer a code note`);
        theme.setContent(css);
        changed.push(noteId);
    }
    for (const [ name, value ] of Object.entries(labels)) {
        if (theme.getOwnedLabelValue(name) !== value) {
            theme.setLabel(name, value);
            changed.push(`#${name}`);
        }
    }

    const setOption = (name, value) => {
        if (core.options.getOptionOrNull(name) !== value) {
            core.options.setOption(name, value);
            changed.push(name);
        }
    };
    for (const [ name, value ] of Object.entries(settings.options)) {
        setOption(name, value);
    }

    // A database made outside Electron (the web image, a headless import) left the desktop tab keys
    // empty. Fill the ones still empty; a key set by hand stays. Browsers keep these keys for their
    // own tabs, so a browser on the same database never gets them. Ctrl+F, zoom and DevTools stay
    // empty in such a database: a page would take those keys from the browser.
    const tabActions = [ "openNewTab", "reopenLastTab", "activateNextTab", "activatePreviousTab" ];
    const desktopDefaults = await asDesktop(() => core.keyboard_actions.getDefaultKeyboardActions());
    for (const { actionName, defaultShortcuts } of desktopDefaults) {
        const name = `keyboardShortcuts${actionName?.[0].toUpperCase()}${actionName?.slice(1)}`;
        if (tabActions.includes(actionName) && defaultShortcuts?.length && !(name in settings.options)
            && core.options.getOptionOrNull(name) === "[]") {
            setOption(name, JSON.stringify(defaultShortcuts));
        }
    }
    return changed;
});

core.getSql().execute("PRAGMA wal_checkpoint(TRUNCATE)");
console.log(JSON.stringify({ changed: changes }));
process.exit(0);
