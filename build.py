"""Build data/*.json for the Archmagic module from the plain-words sources in src/."""
import json, html, os, sys, copy
ROOT = os.path.dirname(os.path.abspath(__file__))
SYS = "/home/claude/frpg1e/data"
sys.path.insert(0, f"{ROOT}/src")
import art, grim, arch, spells, npcs, journal
WEAPONS = {w["name"]: w for w in json.load(open(f"{SYS}/weapons.json"))}
ARMOR = {a["name"]: a for a in json.load(open(f"{SYS}/armor.json"))}
MAGIC = {m["name"]: m for m in json.load(open(f"{SYS}/magic-items.json"))}
BOOK = "Archmagic"
e = html.escape
ORD = {1: "1st", 2: "2nd", 3: "3rd"}
def ordn(n): return ORD.get(n, f"{n}th")


def roll(r):
    base = {"label": "", "kind": "other", "formula": "", "save": "", "each": "", "fn": "", "charges": 0, "note": "", "mode": "",
            "x": "", "choices": [], "table": {"formula": "", "rows": []}}
    if isinstance(r, tuple):
        base.update(label=r[0], kind=r[1], formula=r[2])
        return base
    base.update(label=r["label"], kind=r["kind"])
    if r["kind"] == "table":
        base["table"] = {"formula": r["formula"], "rows": [{"lo": lo, "hi": hi, "text": t, "formula": "", "kind": ""} for lo, hi, t in r["rows"]]}
    return base


def ul(xs): return "<ul>" + "".join(f"<li>{e(x)}</li>" for x in xs) + "</ul>" if xs else ""


def tail(it):
    p = []
    if it.get("stats"): p.append(f"<p><strong>Statistics.</strong> {e(it['stats'])}</p>")
    if it.get("look"): p.append(f"<p><strong>Appearance.</strong> {e(it['look'])}</p>")
    if it.get("note"): p.append(f"<p><em>{e(it['note'])}</em></p>")
    p.append(f'<p class="item-ref">{BOOK} p.{it["pg"]}</p>')
    return "".join(p)


def item(it, folder, desc):
    t = it.get("t", "m")
    rolls = [roll(r) for r in it.get("rolls", [])]
    src = f"Archmagic p.{it['pg']}"
    if t == "w":
        b = WEAPONS[it["base"]]
        s = copy.deepcopy(b["system"])
        if it.get("dmgover"):
            d = it["dmgover"]
            s["damage"] = {"sm": d, "l": d, "smRange": "5-30", "lRange": "5-30"}
        s.update(source=src, proficient=True, equipped=False, description=desc, gpValue="", xp="", rolls=rolls)
        s["magic"] = {"hit": it.get("hit", 0), "dmg": it.get("dmg", 0), "vs": []}
        return {"name": it["n"], "type": "weapon", "img": "icons/svg/sword.svg", "system": s, "folder": folder}
    if t == "a":
        s = copy.deepcopy(ARMOR[it["base"]]["system"])
        s.update(source=src, magic=it.get("ac", 0), equipped=False, description=desc, gpValue="", xp="", rolls=rolls)
        return {"name": it["n"], "type": "armor", "img": "icons/svg/shield.svg", "system": s, "folder": folder}
    c = it.get("c", "artifact")
    s = {"source": src, "xp": "", "gpValue": "", "category": c, "usable": it.get("usable", ""), "description": desc, "rolls": rolls,
         "quantity": 1, "weight": 0, "weightSource": "unspecified"}
    img = {"scroll": "icons/svg/book.svg", "staff": "icons/svg/lightning.svg"}.get(c, "icons/svg/eye.svg")
    return {"name": it["n"], "type": "magic", "img": img, "system": s, "folder": folder}


def artifacts():
    out = []
    for it in art.ITEMS:
        desc = f"<p><em>{e(it['o'])}</em></p>" + ul(it.get("fx")) + tail(it)
        out.append(item({**it, "c": "staff" if it.get("c") == "staff" else "artifact"}, "Artifacts", desc))
    return out


def grimoires():
    out = []
    for it in grim.ITEMS:
        p = [f"<p><em>{e(it['o'])}</em></p>", ul(it.get("fx"))]
        p.append('<table class="book-table"><tr><th>Mastery</th><th>Study</th><th>Int</th><th>What it gives</th></tr>' +
                 "".join(f"<tr><td>{e(a)}</td><td>{e(b)}</td><td>{c}+</td><td>{e(d)}</td></tr>" for a, b, c, d in it["lv"]) + "</table>")
        p.append("<p>Study times add up. The GM rolls the time secretly; studying full time halves it, long absences double or triple it. If the student's Intelligence is too low when the time is up, the text makes no sense to him and more study is useless.</p>")
        if it.get("spells"):
            p.append(f"<p><strong>New spells in the book</strong> (see the grimoire spells compendium): {e(', '.join(it['spells']))}.</p>")
        out.append(item({**it, "c": "scroll", "usable": "M"}, "Grimoires", "".join(p) + tail(it)))
    return out


def archmagics():
    out = []
    for a in arch.ARCH:
        stat = (f"<p><strong>{ordn(a['lvl'])} level archmagic</strong> · Components {e(a['comp'])} · Range {e(a['rng'])} · Casting time {e(a['ct'])} · "
                f"Duration {e(a['dur'])} · Save {e(a['sv'])} · Area {e(a['aoe'])}</p>")
        need = arch_need(a["lvl"])
        p = [stat, f"<p class=\"hint\">Read from the text, never memorized. Needs a magic-user of {ordn(need)} level (casting table) to cast safely; below that, save vs. spells: failure means it simply fails, success means it backfires.</p>",
             "<h3>Effect</h3>", ul(a["effect"]), "<h3>Preparations</h3>", ul(a["prep"]), "<h3>Precautions</h3>", ul(a["prec"]),
             "<h3>Casting</h3>", ul(a["cast"]), "<h3>Backfire</h3>", ul(a["back"])]
        out.append(item({**a, "c": "scroll", "usable": "M"}, f"Archmagics: {ordn(a['lvl'])} level", "".join(p) + tail(a)))
    return out


def arch_need(l): return {10: 20, 11: 22, 12: 24, 13: 26, 14: 28, 15: 30}[l]


def spell_items():
    out = []
    for s in spells.SPELLS:
        desc = ul(s["fx"]) + f'<p class="item-ref">{e(s["src"])} · Archmagic p.{s["pg"]}</p>'
        out.append({"name": s["n"], "type": "spell", "img": "icons/svg/book.svg", "folder": f"{ordn(s['lvl'])} level",
                    "system": {"list": "magicuser", "level": s["lvl"], "school": "", "reversible": False, "components": s["comp"],
                               "range": s["rng"], "castingTime": s["ct"], "duration": s["dur"], "aoe": s["aoe"], "save": s["sv"],
                               "damage": s.get("dmg", ""), "description": desc, "source": f"Archmagic p.{s['pg']}",
                               "rolls": [roll(r) for r in s.get("rolls", [])]}})
    return out


def npc_items(n):
    out = []
    for kind, name, extra in n["items"]:
        if kind == "w":
            b = WEAPONS[name[0]]
            s = copy.deepcopy(b["system"])
            s.update(proficient=True, equipped=True, magic={"hit": name[1], "dmg": name[1], "vs": []}, description="", rolls=[])
            if extra: s["quantity"] = extra
            out.append({"name": name[2], "type": "weapon", "img": "icons/svg/sword.svg", "system": s})
        else:
            m = copy.deepcopy(MAGIC[name])
            m.pop("_id", None)
            if extra: m["system"]["protection"] = {**m["system"].get("protection", {}), **extra}
            m["system"]["equipped"] = True
            out.append(m)
    return out


def actors():
    out = []
    for n in npcs.NPCS:
        bio = "".join(f"<p>{e(x)}</p>" for x in n["bio"]) + ul(n["stat"]) + (f"<p><em>{e(n['note'])}</em></p>" if n.get("note") else "") + f'<p class="item-ref">{BOOK} p.{n["pg"]}</p>'
        out.append({"name": n["n"], "type": "npc", "img": "icons/svg/mystery-man.svg", "folder": None,
                    "system": {"abilities": {k: {"value": v} for k, v in n["ab"].items()},
                               "details": {"race": "human", "alignment": n["al"], "deity": "", "biography": bio},
                               "classes": [{"key": "archmage", "level": n["lvl"], "xp": n["xp"], "matrix": "", "save": "", "hitDie": 0}],
                               "hp": {"value": n["hp"], "max": n["hp"]}, "ac": {"misc": 0, "override": None}, "npc": {"role": "independent"}},
                    "items": npc_items(n)})
    return out


if __name__ == "__main__":
    items = artifacts() + grimoires() + archmagics()
    sp = spell_items()
    names = [i["name"] for i in items + sp]
    assert len(names) == len(set(names)), [n for n in names if names.count(n) > 1]
    os.makedirs(f"{ROOT}/data", exist_ok=True)
    json.dump(items, open(f"{ROOT}/data/items.json", "w"), ensure_ascii=False, indent=0)
    json.dump(sp, open(f"{ROOT}/data/spells.json", "w"), ensure_ascii=False, indent=0)
    json.dump(actors(), open(f"{ROOT}/data/actors.json", "w"), ensure_ascii=False, indent=0)
    pages = [{"name": t, "type": "text", "title": {"show": True, "level": 1}, "text": {"format": 1, "content": c.strip()}, "sort": (i + 1) * 100000}
             for i, (t, c) in enumerate(journal.PAGES)]
    json.dump([{"name": "Archmagic (plain words)", "pages": pages}], open(f"{ROOT}/data/journals.json", "w"), ensure_ascii=False, indent=0)
    print(len(items), "items,", len(sp), "spells,", len(npcs.NPCS), "archmages,", len(pages), "pages")
