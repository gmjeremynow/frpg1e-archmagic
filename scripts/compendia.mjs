/** World compendia built from the module's JSON. */
import { MID } from "./rules.mjs";
export const DATA_VERSION = "1";

const PACKS = {
  items: { name: "archmagic-items", label: "Archmagic (artifacts, grimoires, archmagics)", type: "Item" },
  spells: { name: "archmagic-spells", label: "Archmagic (grimoire spells)", type: "Item" },
  actors: { name: "archmagic-archmages", label: "Archmagic (archmages)", type: "Actor" },
  journal: { name: "archmagic-journal", label: "Archmagic (rules)", type: "JournalEntry" }
};

export async function offerImport() {
  if (game.settings.get(MID, "compendiaVersion") === DATA_VERSION) return;
  const ok = await foundry.applications.api.DialogV2.confirm({
    window: { title: "Archmagic: Compendia" },
    content: "<p>Create the Archmagic world compendia (artifacts, grimoires, the 20 archmagics, the grimoire spells, two sample archmages and the rules in plain words)?</p><p class=\"hint\">You can do this later from Game Settings → Configure Settings → Archmagic.</p>",
    rejectClose: false
  });
  if (ok) await importCompendia();
  else await game.settings.set(MID, "compendiaVersion", DATA_VERSION);
}

async function fresh(def) {
  const existing = game.packs.get(`world.${def.name}`);
  if (existing) await existing.deleteCompendium();
  return foundry.documents.collections.CompendiumCollection.createCompendium({ name: def.name, label: def.label, type: def.type });
}
const json = async f => (await fetch(`modules/${MID}/data/${f}`)).json();

async function fill(def, docs, cls) {
  const pack = await fresh(def);
  const names = [...new Set(docs.map(d => d.folder).filter(Boolean))].sort();
  const folders = await Folder.createDocuments(names.map((name, i) => ({ name, type: def.type, sorting: "a", sort: i * 10 })), { pack: pack.collection });
  const fid = new Map(folders.map(f => [f.name, f.id]));
  for (let i = 0; i < docs.length; i += 50)
    await cls.createDocuments(docs.slice(i, i + 50).map(({ folder, ...d }) => ({ ...d, folder: fid.get(folder) ?? null })), { pack: pack.collection });
}

export async function importCompendia({ confirm = false } = {}) {
  if (!game.user.isGM) return;
  if (confirm) {
    const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: "Rebuild the Archmagic Compendia" },
      content: "<p>Rebuild the Archmagic compendia? Existing copies in this world are replaced.</p>", rejectClose: false });
    if (!ok) return;
  }
  const [items, spells, actors, journals] = await Promise.all(["items.json", "spells.json", "actors.json", "journals.json"].map(json));
  await fill(PACKS.items, items, Item);
  await fill(PACKS.spells, spells, Item);
  await fill(PACKS.actors, actors, Actor);
  const jpack = await fresh(PACKS.journal);
  await JournalEntry.createDocuments(journals, { pack: jpack.collection });
  ui.notifications.info(`Archmagic: ${items.length} items, ${spells.length} spells, ${actors.length} archmages and the rules.`);
  await game.settings.set(MID, "compendiaVersion", DATA_VERSION);
}
