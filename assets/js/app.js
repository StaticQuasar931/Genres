const games = window.GENRES_GAMES || [];
const RAWG_KEY = "79f18210792443bcbddb54aeefd377d9";
const state = { q: "", genre: "All", platform: "All", series: "All", tag: "All", imageSource: "All", sort: "smart", view: "grid", openMode: "official", boldMode: "specific", selected: null };
const root = document.querySelector("#app");
const bySlug = new Map(games.map(g => [g.slug, g]));
const countBy = (getter) => games.reduce((m,g) => { const vals = Array.isArray(getter(g)) ? getter(g) : [getter(g)]; vals.forEach(v => v && m.set(v, (m.get(v) || 0) + 1)); return m; }, new Map());
const genres = ["All", ...[...countBy(g => g.genres).keys()].sort()];
const platforms = ["All", ...[...countBy(g => g.platform).keys()].sort()];
const series = ["All", ...[...countBy(g => g.series).keys()].filter(x => x !== "Standalone").sort()];
const tags = ["All", ...[...countBy(g => g.tags).keys()].sort().slice(0, 60)];
const imageSources = ["All", ...[...countBy(g => g.imageSource).keys()].sort()];
function esc(v){ return String(v ?? "").replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c])); }
function searchable(g){ return [g.title, ...g.altNames, ...g.genres, ...g.subgenres, ...g.tags, g.platform, g.series, g.added, g.updated, g.imageSource].join(" ").toLowerCase(); }
function isBold(g){ return state.boldMode === "off" ? false : state.boldMode === "broad" ? g.broadBold : g.specificBold; }
function openUrl(g){
  if (state.openMode === "official") return g.officialUrl;
  if (location.protocol === "file:") return g.localPath;
  const marker = "/gm3z/";
  const href = location.href;
  if (href.includes(marker)) return href.slice(0, href.indexOf(marker) + marker.length - 1) + g.localPath;
  return g.localPath;
}
function filtered(){
  const parts = state.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return games.filter(g => !parts.length || parts.every(p => searchable(g).includes(p)))
    .filter(g => state.genre === "All" || g.genres.includes(state.genre))
    .filter(g => state.platform === "All" || g.platform === state.platform)
    .filter(g => state.series === "All" || g.series === state.series)
    .filter(g => state.tag === "All" || g.tags.includes(state.tag))
    .filter(g => state.imageSource === "All" || g.imageSource === state.imageSource)
    .sort((a,b) => {
      if (state.sort === "az") return a.title.localeCompare(b.title, undefined, { numeric: true });
      if (state.sort === "updated") return (b.updated ? 1 : 0) - (a.updated ? 1 : 0) || a.title.localeCompare(b.title);
      if (state.sort === "series") return a.series.localeCompare(b.series) || a.title.localeCompare(b.title);
      if (state.sort === "image") return a.imageSource.localeCompare(b.imageSource) || a.title.localeCompare(b.title);
      return (isBold(b) ? 1 : 0) - (isBold(a) ? 1 : 0) || (b.updated ? 1 : 0) - (a.updated ? 1 : 0) || a.title.localeCompare(b.title);
    });
}
function options(items, active){ return items.map(x => '<option value="'+esc(x)+'" '+(x===active?'selected':'')+'>'+esc(x)+'</option>').join(""); }
function hi(title){
  const safe = esc(title);
  if (!state.q.trim()) return safe;
  for (const part of state.q.trim().split(/\s+/).filter(Boolean)) {
    const re = new RegExp(part.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/[{}]/g, "\\$&"), "ig");
    return safe.replace(re, m => "<mark>"+m+"</mark>");
  }
  return safe;
}
function render(){
  const rows = filtered();
  const genreCounts = countBy(g => g.genres);
  const selected = state.selected ? bySlug.get(state.selected) : null;
  root.innerHTML = `
  <div class="layout">
    <aside class="sidebar">
      <div class="brand"><h1>Static<span>Games</span></h1><p>Real-image game finder with backup-site links</p></div>
      <div class="stats">
        <div class="stat"><strong>${games.length}</strong><small>Clean games</small></div>
        <div class="stat"><strong>${genres.length - 1}</strong><small>Genres</small></div>
        <div class="stat"><strong>Strict</strong><small>Highlight mode</small></div>
        <div class="stat"><strong>Real</strong><small>Local covers</small></div>
      </div>
      <div class="side-title">Genres</div>
      <div class="side-list">${genres.map(g => `<button class="side-btn ${state.genre===g?'active':''}" data-genre="${esc(g)}"><span>${esc(g)}</span><b>${g==="All"?games.length:genreCounts.get(g)}</b></button>`).join("")}</div>
    </aside>
    <main class="main">
      <section class="hero">
        <h2>Find the right <span>game</span>, then open the right link.</h2>
        <p>Search names, alt names, tags, subgenres, series, update dates, image source, and similar games. Official opens StaticQuasar931. Local keeps the same game path for backup sites.</p>
        <div class="searchbar">
          <input class="field" id="q" value="${esc(state.q)}" placeholder="Search Drive Mad, cars, physics, updated, RAWG, FNAF...">
          <select class="select" id="platform">${options(platforms, state.platform)}</select>
          <select class="select" id="tag">${options(tags, state.tag)}</select>
          <select class="select" id="sort">
            <option value="smart" ${state.sort==="smart"?"selected":""}>Smart sort</option>
            <option value="az" ${state.sort==="az"?"selected":""}>A to Z</option>
            <option value="updated" ${state.sort==="updated"?"selected":""}>Updated</option>
            <option value="series" ${state.sort==="series"?"selected":""}>Series</option>
            <option value="image" ${state.sort==="image"?"selected":""}>Image source</option>
          </select>
        </div>
        <div class="chips">
          <span class="seg" title="Official uses the StaticQuasar931 Google Site. Local uses the same game path on whatever backup site/domain this page is hosted on.">
            <button data-openmode="official" class="${state.openMode==="official"?"active":""}">Official</button>
            <button data-openmode="local" class="${state.openMode==="local"?"active":""}">Local</button>
          </span>
          <span class="seg" title="Specific bold only uses the original/high-priority list. Broad bold also highlights major series and popular games.">
            <button data-boldmode="specific" class="${state.boldMode==="specific"?"active":""}">Specific bold</button>
            <button data-boldmode="broad" class="${state.boldMode==="broad"?"active":""}">Broad bold</button>
            <button data-boldmode="off" class="${state.boldMode==="off"?"active":""}">Off</button>
          </span>
          <select class="select" id="imageSource" style="max-width:190px">${options(imageSources, state.imageSource)}</select>
          <button class="chip" id="clear">Clear</button>
        </div>
        <div class="chips">${series.slice(0, 18).map(s => `<button class="chip ${state.series===s?'active':''}" data-series="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      </section>
      <div class="toolbar">
        <div class="muted">${rows.length} games shown</div>
        <div class="seg"><button data-view="grid" class="${state.view==="grid"?"active":""}" title="Grid view">▦</button><button data-view="list" class="${state.view==="list"?"active":""}" title="Useful row view">☰</button></div>
      </div>
      ${selected ? detail(selected) : ""}
      ${rows.length ? `<section class="grid ${state.view==="list"?"list":""}">${rows.map(card).join("")}</section>` : noResults()}
      <p class="rawg-note"><a href="https://rawg.io/" target="_blank" rel="noopener">RAWG</a> provides some game metadata and images. StaticQuasar931 image repo is used first.</p>
    </main>
  </div>`;
  bind();
}
function card(g){
  const title = isBold(g) ? "<strong>"+hi(g.title)+"</strong>" : hi(g.title);
  return `<article class="card">
    <img class="cover" src="${esc(g.image)}" alt="${esc(g.title)} cover" loading="lazy">
    <div class="body">
      <h3 class="title">${title}</h3>
      <div class="meta">${g.genres.slice(0,3).map(x=>`<span class="pill">${esc(x)}</span>`).join("")}<span class="pill">${esc(g.platform)}</span><span class="pill ${g.imageSource==='Static image repo'||g.imageSource==='RAWG'?'good':''}">${esc(g.imageSource)}</span>${g.updated?'<span class="pill">Updated '+esc(g.updated)+'</span>':""}</div>
      <div class="meta">${g.subgenres.slice(0,5).map(x=>`<button class="pill ghost" data-tagpick="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      <div class="actions"><a class="open" href="${esc(openUrl(g))}" target="_blank" rel="noopener">Open ${state.openMode === "official" ? "Official" : "Local"}</a><button class="ghost" data-select="${esc(g.slug)}">Details</button><button class="ghost" data-copy="${esc(g.title)}">Copy</button></div>
    </div>
  </article>`;
}
function detail(g){
  const similar = (g.similar || []).map(s => bySlug.get(s.slug)).filter(Boolean);
  return `<section class="detail"><div class="detail-grid"><img src="${esc(g.image)}" alt="${esc(g.title)} cover"><div><h3 class="title">${isBold(g)?"<strong>"+esc(g.title)+"</strong>":esc(g.title)}</h3><p class="muted">Series: ${esc(g.series)}. Opens as ${state.openMode === "official" ? "the StaticQuasar931 Google Site page" : "the matching local backup-site path"}.</p><div class="meta">${g.tags.slice(0,14).map(t=>`<button class="pill ghost" data-tagpick="${esc(t)}">${esc(t)}</button>`).join("")}</div><div class="actions" style="margin-top:10px"><a class="open" href="${esc(openUrl(g))}" target="_blank" rel="noopener">Open game</a><button class="ghost" data-close>Close</button></div><h4>Similar on this site</h4><div class="chips">${similar.slice(0,8).map(s=>`<button class="chip" data-select="${esc(s.slug)}">${esc(s.title)}</button>`).join("")}</div></div></div></section>`;
}
function noResults(){
  return `<div class="empty"><h3>No exact site match.</h3><p class="muted">Try fewer words, clear filters, or use RAWG to suggest tags and match games already on this site.</p><button class="open" id="rawgSuggest">Find related site games</button><div id="rawgBox" class="chips"></div></div>`;
}
function bind(){
  document.querySelector("#q")?.addEventListener("input", e => { state.q = e.target.value; state.selected = null; render(); });
  document.querySelector("#platform")?.addEventListener("change", e => { state.platform = e.target.value; render(); });
  document.querySelector("#tag")?.addEventListener("change", e => { state.tag = e.target.value; render(); });
  document.querySelector("#sort")?.addEventListener("change", e => { state.sort = e.target.value; render(); });
  document.querySelector("#imageSource")?.addEventListener("change", e => { state.imageSource = e.target.value; render(); });
  document.querySelector("#clear")?.addEventListener("click", () => { Object.assign(state,{q:"",genre:"All",platform:"All",series:"All",tag:"All",imageSource:"All",selected:null}); render(); });
  document.querySelectorAll("[data-genre]").forEach(b => b.addEventListener("click", () => { state.genre = b.dataset.genre; state.selected = null; render(); }));
  document.querySelectorAll("[data-series]").forEach(b => b.addEventListener("click", () => { state.series = state.series === b.dataset.series ? "All" : b.dataset.series; render(); }));
  document.querySelectorAll("[data-openmode]").forEach(b => b.addEventListener("click", () => { state.openMode = b.dataset.openmode; render(); }));
  document.querySelectorAll("[data-boldmode]").forEach(b => b.addEventListener("click", () => { state.boldMode = b.dataset.boldmode; render(); }));
  document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => { state.view = b.dataset.view; render(); }));
  document.querySelectorAll("[data-select]").forEach(b => b.addEventListener("click", () => { state.selected = b.dataset.select; window.scrollTo({top:0,behavior:"smooth"}); render(); }));
  document.querySelectorAll("[data-tagpick]").forEach(b => b.addEventListener("click", () => { state.tag = b.dataset.tagpick; render(); }));
  document.querySelector("[data-close]")?.addEventListener("click", () => { state.selected = null; render(); });
  document.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => { await navigator.clipboard?.writeText(b.dataset.copy); b.textContent = "Copied"; setTimeout(()=>b.textContent="Copy", 900); }));
  document.querySelector("#rawgSuggest")?.addEventListener("click", rawgSuggest);
}
async function rawgSuggest(){
  const box = document.querySelector("#rawgBox");
  box.textContent = "Checking RAWG...";
  try {
    const res = await fetch("https://api.rawg.io/api/games?search="+encodeURIComponent(state.q)+"&page_size=1&key="+RAWG_KEY);
    const json = await res.json();
    const first = json.results?.[0];
    const rawTags = [...(first?.genres || []).map(x=>x.name.toLowerCase()), ...(first?.tags || []).slice(0,10).map(x=>x.name.toLowerCase())];
    const picks = games.map(g => ({ g, score: g.tags.filter(t => rawTags.includes(t)).length + g.genres.filter(t => rawTags.includes(t.toLowerCase())).length })).filter(x => x.score).sort((a,b)=>b.score-a.score).slice(0,8);
    box.innerHTML = picks.length ? picks.map(x => `<button class="chip" data-select="${esc(x.g.slug)}">${esc(x.g.title)}</button>`).join("") : "RAWG found a game, but no strong local match.";
    box.querySelectorAll("[data-select]").forEach(b => b.addEventListener("click", () => { state.selected = b.dataset.select; render(); }));
  } catch {
    box.textContent = "RAWG lookup failed. Search still works locally.";
  }
}
render();
