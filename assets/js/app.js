const state = {
  query: "",
  genre: "All",
  platform: "All",
  series: "All",
  featured: false,
  recent: false,
  sort: "featured",
  view: "grid",
};

const appRoot = document.querySelector("#app");
const games = window.GENRES_GAMES;

const countBy = (field) => games.reduce((acc, game) => {
  const values = Array.isArray(game[field]) ? game[field] : [game[field]];
  values.forEach((value) => acc.set(value, (acc.get(value) || 0) + 1));
  return acc;
}, new Map());

const genres = ["All", ...[...countBy("genres").keys()].sort()];
const platforms = ["All", ...[...countBy("platform").keys()].sort()];
const series = ["All", ...[...countBy("series").keys()].filter((item) => item !== "Standalone").sort()];

function searchable(game) {
  return [
    game.title,
    game.genres.join(" "),
    game.platform,
    game.series,
    game.tags.join(" "),
    game.recent,
  ].join(" ").toLowerCase();
}

function highlight(title) {
  const q = state.query.trim();
  if (!q) return gameTitle(title);
  const safe = q.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/[{}]/g, "\\$&");
  return gameTitle(title).replace(new RegExp(safe, "ig"), (match) => "<mark>" + match + "</mark>");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
}

function gameTitle(title) {
  const featured = isFeaturedTitle(title);
  const escaped = escapeHtml(title);
  return featured ? "<strong>" + escaped + "</strong>" : escaped;
}

function isFeaturedTitle(title) {
  return games.find((game) => game.title === title)?.featured;
}

function filteredGames() {
  const q = state.query.trim().toLowerCase();
  return games
    .filter((game) => !q || q.split(/\s+/).every((part) => searchable(game).includes(part)))
    .filter((game) => state.genre === "All" || game.genres.includes(state.genre))
    .filter((game) => state.platform === "All" || game.platform === state.platform)
    .filter((game) => state.series === "All" || game.series === state.series)
    .filter((game) => !state.featured || game.featured)
    .filter((game) => !state.recent || game.recent)
    .sort((a, b) => {
      if (state.sort === "az") return a.title.localeCompare(b.title, undefined, { numeric: true });
      if (state.sort === "za") return b.title.localeCompare(a.title, undefined, { numeric: true });
      if (state.sort === "genre") return a.genres[0].localeCompare(b.genres[0]) || a.title.localeCompare(b.title);
      if (state.sort === "recent") return (b.recent ? 1 : 0) - (a.recent ? 1 : 0) || a.title.localeCompare(b.title);
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.title.localeCompare(b.title);
    });
}

function optionList(items, selected) {
  return items.map((item) => '<option value="' + item + '"' + (item === selected ? " selected" : "") + ">" + item + "</option>").join("");
}

function render() {
  const results = filteredGames();
  const genreCounts = countBy("genres");
  appRoot.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <h1 class="brand__title">Static<span>Games</span></h1>
          <div class="brand__meta">Fast genre browser with local covers</div>
        </div>
        <div class="stat-grid">
          <div class="stat"><strong>${games.length}</strong><span>Games</span></div>
          <div class="stat"><strong>${genres.length - 1}</strong><span>Genres</span></div>
          <div class="stat"><strong>${games.filter((game) => game.featured).length}</strong><span>Bold picks</span></div>
          <div class="stat"><strong>${games.filter((game) => game.recent).length}</strong><span>Recent</span></div>
        </div>
        <div class="side-heading">Genres</div>
        <div class="genre-list">
          ${genres.map((genre) => `
            <button class="genre-button ${state.genre === genre ? "is-active" : ""}" data-genre="${genre}">
              <span>${genre}</span><b>${genre === "All" ? games.length : genreCounts.get(genre)}</b>
            </button>
          `).join("")}
        </div>
      </aside>
      <main class="main">
        <section class="hero">
          <h1>Find every <span>game</span> faster.</h1>
          <p>Search titles, series, platforms, genres, tags, recent additions, and highlighted big games from one flexible page.</p>
          <div class="controls">
            <label class="search-wrap">
              <input id="search" value="${state.query.replace(/"/g, "&quot;")}" placeholder="Search Minecraft, FNF, horror, IO, recent, sports..." autocomplete="off">
            </label>
            <select id="platform" class="select" aria-label="Platform filter">${optionList(platforms, state.platform)}</select>
            <select id="sort" class="select" aria-label="Sort games">
              <option value="featured" ${state.sort === "featured" ? "selected" : ""}>Featured first</option>
              <option value="az" ${state.sort === "az" ? "selected" : ""}>A to Z</option>
              <option value="za" ${state.sort === "za" ? "selected" : ""}>Z to A</option>
              <option value="genre" ${state.sort === "genre" ? "selected" : ""}>Genre</option>
              <option value="recent" ${state.sort === "recent" ? "selected" : ""}>Recent</option>
            </select>
          </div>
          <div class="filter-row">
            <button class="chip ${state.featured ? "is-active" : ""}" id="featuredOnly">Bold games</button>
            <button class="chip ${state.recent ? "is-active" : ""}" id="recentOnly">Recent adds</button>
            <button class="chip" id="clearFilters">Clear filters</button>
          </div>
          <div class="chip-row">
            ${series.slice(0, 18).map((name) => `<button class="chip ${state.series === name ? "is-active" : ""}" data-series="${name}">${name}</button>`).join("")}
          </div>
        </section>
        <div class="tool-strip">
          <div class="result-count">${results.length} result${results.length === 1 ? "" : "s"} shown</div>
          <div class="view-toggle" aria-label="View mode">
            <button title="Grid view" data-view="grid" class="${state.view === "grid" ? "is-active" : ""}">▦</button>
            <button title="List view" data-view="list" class="${state.view === "list" ? "is-active" : ""}">☰</button>
          </div>
        </div>
        ${results.length ? `<section class="grid ${state.view === "list" ? "is-list" : ""}">${results.map(renderCard).join("")}</section>` : '<div class="empty">No games match that search. Clear filters or try a shorter keyword.</div>'}
      </main>
    </div>
  `;
  bindEvents();
  const search = document.querySelector("#search");
  if (search && document.activeElement?.id === "search") {
    search.focus();
    search.setSelectionRange(search.value.length, search.value.length);
  }
}

function renderCard(game) {
  const safeTitle = escapeHtml(game.title);
  return `
    <article class="card" data-title="${safeTitle}">
      <img class="card__image" src="${game.image}" alt="${safeTitle} cover" loading="lazy">
      <div class="card__body">
        <h2 class="card__title">${highlight(game.title)}</h2>
        <div class="meta-line">
          ${game.genres.slice(0, 3).map((genre) => `<span class="pill">${genre}</span>`).join("")}
          <span class="pill">${game.platform}</span>
          ${game.recent ? `<span class="pill">Added ${game.recent}</span>` : ""}
        </div>
        <div class="card__actions">
          <a class="open-link" href="${game.url}" target="_blank" rel="noopener">Open</a>
          <button class="ghost-button" data-copy="${safeTitle}">Copy name</button>
        </div>
      </div>
    </article>
  `;
}

function bindEvents() {
  document.querySelector("#search")?.addEventListener("input", (event) => {
    state.query = event.target.value;
    render();
  });
  document.querySelector("#platform")?.addEventListener("change", (event) => {
    state.platform = event.target.value;
    render();
  });
  document.querySelector("#sort")?.addEventListener("change", (event) => {
    state.sort = event.target.value;
    render();
  });
  document.querySelector("#featuredOnly")?.addEventListener("click", () => {
    state.featured = !state.featured;
    render();
  });
  document.querySelector("#recentOnly")?.addEventListener("click", () => {
    state.recent = !state.recent;
    render();
  });
  document.querySelector("#clearFilters")?.addEventListener("click", () => {
    Object.assign(state, { query: "", genre: "All", platform: "All", series: "All", featured: false, recent: false });
    render();
  });
  document.querySelectorAll("[data-genre]").forEach((button) => {
    button.addEventListener("click", () => {
      state.genre = button.dataset.genre;
      render();
    });
  });
  document.querySelectorAll("[data-series]").forEach((button) => {
    button.addEventListener("click", () => {
      state.series = state.series === button.dataset.series ? "All" : button.dataset.series;
      render();
    });
  });
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      render();
    });
  });
  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      await navigator.clipboard?.writeText(button.dataset.copy);
      button.textContent = "Copied";
      window.setTimeout(() => { button.textContent = "Copy name"; }, 900);
    });
  });
}

render();
