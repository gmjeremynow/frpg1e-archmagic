/**
 * Archmagic for 1e FRPG. The archmage subclass, artifacts, grimoires and archmagic rituals from Archmagic:
 * Gamemaster Sourcebook (Mayfair Games Role Aids, 1993), restated in plain words.
 */
import * as AM from "./rules.mjs";
import { renderArchmageTab } from "./sheet-tab.mjs";
import { offerImport, importCompendia } from "./compendia.mjs";

const MID = AM.MID;
let API = null;

Hooks.once("frpg1e.init", api => {
  API = api;
  if (!api.registerClass) { console.error(`${MID} | needs 1e FRPG 0.38.0 or later`); return; }
  api.registerSpellProgression(AM.KEY, AM.SPELLS);
  api.registerClass(AM.KEY, AM.classDef());
});

Hooks.once("init", () => {
  game.settings.register(MID, "compendiaVersion", { scope: "world", config: false, type: String, default: "" });
  game.settings.registerMenu(MID, "rebuild", { name: "Archmagic compendia", label: "Rebuild the Archmagic compendia", icon: "fa-solid fa-hat-wizard",
    type: class extends foundry.applications.api.ApplicationV2 { render() { importCompendia({ confirm: true }); return this; } }, restricted: true });
  game.archmagic = { importCompendia, rules: AM };
});

Hooks.once("ready", () => {
  if (!API?.registerClass) ui.notifications.error("Archmagic needs 1e FRPG (Table Edition) 0.38.0 or later.", { permanent: true });
  else if (game.user.isGM) offerImport();
});

/** Record tab notes; they never block anything. */
Hooks.on("frpg1e.prepareCharacter", sys => {
  const classes = sys.classInfo ?? [];
  const c = classes.find(x => x.key === AM.KEY);
  if (!c) return;
  const notes = sys.settingNotes ?? (sys.settingNotes = []);
  const T = "Archmage (Archmagic)";
  const ab = sys.abilities ?? {};
  const low = Object.entries(AM.MINIMUMS).filter(([k, m]) => (ab[k]?.value ?? 0) < m).map(([k, m]) => `${k.toUpperCase()} ${m}`);
  if (low.length) notes.push(`${T}: below the minimum ability scores (${low.join(", ")}).`);
  if (!AM.raceOK(sys.details?.race)) notes.push(`${T}: only humans, elves and half-elves are known to have become archmages.`);
  if (classes.length > 1) notes.push(`${T}: an archmage forsakes every other class.`);
  if ((c.level ?? 0) < AM.START) notes.push(`${T}: the subclass begins at 18th level; below that, use the magic-user.`);
});
Hooks.on("renderCharacterSheet", (app, element) => renderArchmageTab(app, element));
