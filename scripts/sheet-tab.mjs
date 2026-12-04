/** Archmage tab on the character and NPC sheets. */
import * as AM from "./rules.mjs";

const box = (title, body) => `<div class="box"><h3 class="box-title">${title}</h3>${body}</div>`;
const level = actor => (actor.system.classInfo ?? []).find(x => x.key === AM.KEY)?.level ?? 0;

export function renderArchmageTab(app, element) {
  const root = element instanceof HTMLElement ? element : element?.[0] ?? app.element;
  const actor = app.actor ?? app.document;
  if (!root || !actor || !["character", "npc"].includes(actor.type)) return;
  const tabs = root.querySelector(".sheet-tabs"), scroll = root.querySelector(".tab-scroll");
  root.querySelector(".tab-body[data-tab='archmage']")?.remove();
  tabs?.querySelector("[data-tab='archmage']")?.remove();
  const html = tabHTML(actor);
  if (!tabs || !scroll || !html) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.dataset.action = "sheetTab"; btn.dataset.tab = "archmage"; btn.textContent = "Archmage";
  tabs.append(btn);
  const sec = document.createElement("section");
  sec.className = "tab-body am-tab"; sec.dataset.tab = "archmage"; sec.innerHTML = html;
  scroll.append(sec);
  if (app._tab === "archmage") { btn.classList.add("active"); sec.classList.add("active"); }
  sec.querySelectorAll("[data-am-roll]").forEach(b => b.addEventListener("click", () => roll(actor, b.dataset.amRoll)));
}

export function tabHTML(actor) {
  const L = level(actor);
  if (!L) return "";
  const s = actor.system;
  const int = s.abilities?.int?.value ?? 0, wis = s.abilities?.wis?.value ?? 0;
  const t = AM.archByTable(L), c = AM.archByCasting(L), w = AM.atWill(L);
  const out = [];
  out.push(box(`Archmage ${L} <span class="hint">(${AM.SRC})</span>`, `
    <table class="am-table">
      <tr><th>Magic resistance</th><td>${L}%</td><td class="hint">Only against spells cast by magic-users of lower level than ${L}th.</td></tr>
      <tr><th>Spellcraft</th><td>Always</td><td class="hint">Gains the spellcraft proficiency if he lacks it, with no -2 penalty when using it.</td></tr>
      <tr><th>Detect magic</th><td>100' radius</td><td class="hint">Always on; he knows the school of the magic he senses (alteration, necromancy and so on).</td></tr>
      <tr><th>Divination warning</th><td>Always</td><td class="hint">He knows at once when he is the subject of any divination, however far away. With a save vs. spells he also knows the spell and where it is cast.</td></tr>
      <tr><th>1st level spells at will</th><td>${w}</td><td class="hint">One at 21st level, two at 24th, and so on. Each is chosen when the level is reached, from spells he can use; no components, 1 round to cast.</td></tr>
      <tr><th>Archmagic</th><td>${t ? `up to ${AM.ord(t)} level` : "none yet"}</td><td class="hint">By the spell progression table (10th at 21st level, 11th at 23rd, up to 15th at 31st). The casting table on p.41 asks only ${AM.ord(20)} level for 10th, ${AM.ord(22)} for 11th and so on: by it, up to ${c ? AM.ord(c) : "none"}. The GM picks one.</td></tr>
    </table>
    <p><button type="button" data-am-roll="divination"><i class="fa-solid fa-eye"></i> Divination: save vs. spells</button>
       <button type="button" data-am-roll="copy"><i class="fa-solid fa-scroll"></i> Copy an archmagic</button>
       <button type="button" data-am-roll="research"><i class="fa-solid fa-flask"></i> Research an archmagic</button></p>
    <p class="hint">Copying and research both use (Intelligence ${int} + Wisdom ${wis} + level ${L}) minus the spell level, as a percentage.</p>`));
  out.push(box("Drawbacks", `<ul class="am-list">
    <li>He gives off magical energy all the time: other magic-users within 10' detect him automatically, as with detect magic, unless he finds a way to cloak it.</li>
    <li>He is a being of obvious power and the target of those who would kill or subvert such beings.</li>
    <li>He has forsaken every other class and can never begin another.</li></ul>`));
  out.push(box("Rules to remember", `<ul class="am-list">
    <li>Requirements: Intelligence and Wisdom 17, Dexterity and Constitution 14, Strength 11. Only humans, elves and half-elves are known to have become archmages.</li>
    <li>Begins when a magic-user reaches 18th level and commits himself entirely to magic. Hit dice, saves, attacks, weapons and armor as a magic-user.</li>
    <li>Archmagics are never memorized: read from the text each time. Casting one below the needed level: save vs. spells; a failure means it simply fails, a success means it backfires.</li></ul>`));
  return out.join("");
}

async function card(actor, title, sub, r, line) {
  return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), rolls: r ? [r] : [],
    content: `<div class="frpg1e-card"><header class="card-head"><div><div class="card-title">${foundry.utils.escapeHTML(actor.name)}: ${title}</div><div class="card-sub">${sub}</div></div></header><p>${line}</p></div>` });
}

async function roll(actor, kind) {
  const L = level(actor), s = actor.system;
  const int = s.abilities?.int?.value ?? 0, wis = s.abilities?.wis?.value ?? 0;
  if (kind === "divination") {
    const need = s.saves?.sp?.value ?? 0;
    const r = await new Roll("1d20").evaluate();
    return card(actor, "Divination warning", `Save vs. spells ${need}`, r, r.total >= need ? "<strong>Saved:</strong> he knows the spell and where it is being cast." : "He knows he is being divined, but not how or from where.");
  }
  const lv = Number(await foundry.applications.api.DialogV2.prompt({ window: { title: "Archmagic level" }, rejectClose: false,
    content: `<div class="form-group"><label>Spell level</label><input type="number" name="lv" value="10" min="10" max="15"></div>`,
    ok: { callback: (e, b) => b.form.elements.lv.value } })) || 0;
  if (!lv) return null;
  const pct = int + wis + L - lv;
  const r = await new Roll("1d100").evaluate();
  if (kind === "copy") return card(actor, `Copy a ${AM.ord(lv)} level archmagic`, `${pct}% (Int + Wis + level − spell level)`, r,
    r.total <= pct ? "<strong>Correct copy.</strong>" : "<strong>Flawed copy:</strong> it will automatically backfire. A week of study and a Wisdom check reveal the flaw.");
  const close = r.total > pct && r.total <= pct + 10;
  return card(actor, `Research a ${AM.ord(lv)} level archmagic`, `${pct}% (Int + Wis + level − spell level)`, r,
    r.total <= pct ? "<strong>Success:</strong> the spell is created and must be scribed." :
      close ? "<strong>Failed, within 10%:</strong> he believes it worked and scribes a wrong spell (GM decides its effects). <em>Keep this from the player.</em>" :
        "<strong>Failed:</strong> start again; half the time is needed thanks to experience.");
}
