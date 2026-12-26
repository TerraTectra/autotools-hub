(() => {
  "use strict";
  const root = document.querySelector("#projects");
  const controls = document.querySelector("#catalog-controls");
  if (!root || !controls) return;
  const cards = [...root.querySelectorAll(".offers > .offer.project")];
  const query = controls.querySelector("#catalog-query");
  const game = controls.querySelector("#catalog-game");
  const clear = controls.querySelector("#catalog-clear");
  const sort = controls.querySelector("#catalog-sort") || {value:"",addEventListener(){}};
  const offers = root.querySelector(".offers");
  if (!query || !game || !clear || !offers) return;
  const status = controls.querySelector("#catalog-status");
  const empty = root.querySelector("#catalog-empty");
  const normalize = s => s.normalize("NFKC").toLowerCase().replace(/ё/g,"е")
    .replace(/[\p{P}\p{Z}\s]+/gu," ").trim();
  // Only game labels from card metadata, never infer games from descriptions.
  const groups = [
    ["0 A.D.",["0 A.D.","0 AD"]],["Bannerlord",["Bannerlord"]],
    ["Cataclysm: Bright Nights",["Cataclysm: Bright Nights","CBN","Bright Nights"]],
    ["Cataclysm: DDA",["Cataclysm: DDA","CDDA","Cataclysm DDA"]],
    ["Cyberpunk 2077",["Cyberpunk 2077"]],["Dwarf Fortress",["Dwarf Fortress","DFHack"]],
    ["Endless Sky",["Endless Sky"]],["Factorio",["Factorio"]],
    ["Fallout",["Fallout"]],["Freeciv",["Freeciv"]],["Luanti",["Luanti","Minetest"]],
    ["Minecraft Java",["Minecraft Java"]],["Mineclonia",["Mineclonia"]],
    ["Mindustry",["Mindustry"]],["OpenMW",["OpenMW"]],
    ["OpenRA",["OpenRA"]],["OpenRCT2",["OpenRCT2"]],
    ["OpenTTD",["OpenTTD"]],["Project Zomboid",["Project Zomboid","PZ"]],
    ["RimWorld",["RimWorld"]],["Skyrim",["Skyrim"]],["Simutrans",["Simutrans","Simutrans-Extended"]],["Stardew Valley",["Stardew Valley"]],
    ["Unciv",["Unciv"]],["Vintage Story",["Vintage Story"]],
    ["Wesnoth",["Battle for Wesnoth","Wesnoth","Битва за Веснот"]],["WoW Forever",["WoW Forever","World of Warcraft Forever","Вов Форевер"]]
  ];
  const entries = cards.map(card => {
    const meta = card.querySelector("h3 + p")?.textContent || "";
    const header = normalize(meta.split("·")[0]);
    const matched = groups.filter(([, aliases]) => aliases.some(alias => {
      const term = normalize(alias);
      // A prefix followed by a delimiter or version; avoid substring matches.
      return header === term || header.startsWith(term+" ") || header.endsWith(" "+term);
    }));
    const keys = matched.length ? matched.map(g => g[0]) : ["Общие материалы и другие игры"];
    const search = normalize([card.textContent, card.querySelector("a.project-link")?.getAttribute("href") || "", ...matched.flatMap(g=>g[1])].join(" "));
    return {card, keys, search};
  });
  const counts = new Map();
  entries.forEach(e=>e.keys.forEach(k=>counts.set(k,(counts.get(k)||0)+1)));
  for (const [label, count] of [...counts].sort((a,b)=>a[0].localeCompare(b[0],"en",{numeric:true}))) {
    const option = new Option(label+" ("+count+")",label);
    game.add(option);
  }
  let appliedSort = "";
  function restoreFromUrl() {
    const params = new URL(location.href).searchParams;
    query.value = (params.get("q") || "").slice(0,160);
    const requestedGame = params.get("game") || "";
    const knownGame = [...counts.keys()].find(label => normalize(label) === normalize(requestedGame));
    game.value = knownGame || "";
    sort.value = params.get("sort") === "newest" ? "newest" : "";
  }
  function updateUrl() {
    const url = new URL(location.href);
    const set = (key,value) => value ? url.searchParams.set(key,value) : url.searchParams.delete(key);
    set("q",query.value.trim()); set("game",game.value); set("sort",sort.value);
    try { if (url.href !== location.href) history.replaceState(history.state,"",url.href); }
    catch (_) { /* Filtering still works in restricted/offline contexts. */ }
  }
  function render() {
    if (appliedSort !== sort.value) {
      const arranged = sort.value === "newest" ? [...entries].reverse() : entries;
      for (const e of arranged) offers.append(e.card);
      appliedSort = sort.value;
    }
    const words = normalize(query.value).split(" ").filter(Boolean);
    let visible = 0;
    for (const e of entries) {
      const show = (!game.value || e.keys.includes(game.value)) && words.every(w=>e.search.includes(w));
      e.card.hidden = !show;
      if (show) visible++;
    }
    status.textContent = "Показано "+visible+" из "+entries.length;
    empty.hidden = visible !== 0;
    clear.disabled = !query.value && !game.value && !sort.value;
  }
  const handleChange = () => { render(); updateUrl(); };
  query.addEventListener("input",handleChange);
  game.addEventListener("change",handleChange);
  sort.addEventListener("change",handleChange);
  clear.addEventListener("click",()=>{query.value="";game.value="";sort.value="";handleChange();query.focus();});
  controls.addEventListener("submit",event=>event.preventDefault());
  window.addEventListener("popstate",()=>{restoreFromUrl();render();});
  restoreFromUrl();
  render();
  controls.hidden = false;
})();
