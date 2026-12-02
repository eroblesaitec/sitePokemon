/* ===== CONFIGURACIÓN ===== */
const API_BASE = 'https://pokeapi.co/api/v2';   // ✅ URL base correcta
const STAT_MAX = 255;

let favorites = JSON.parse(localStorage.getItem('pokeFavorites')) || [];

/* Paleta oficial de tipos (para las píldoras y el encabezado) */
const TYPE_COLORS = {
    normal:'#A8A77A', fire:'#EE8130', water:'#6390F0', electric:'#F7D02C',
    grass:'#7AC74C', ice:'#96D9D6', fighting:'#C22E28', poison:'#A33EA1',
    ground:'#E2BF65', flying:'#A98FF3', psychic:'#F95587', bug:'#A6B91A',
    rock:'#B6A136', ghost:'#735797', dragon:'#6F35FC', dark:'#705746',
    steel:'#B7B7CE', fairy:'#D685FF'
};
const STAT_LABELS = {
    'hp':'HP','attack':'Ataque','defense':'Defensa','special-attack':'At. Esp.',
    'special-defense':'Def. Esp.','speed':'Velocidad'
};
const STAT_COLORS = {
    'hp':'var(--hp)','attack':'var(--attack)','defense':'var(--defense)',
    'special-attack':'var(--sp-attack)','special-defense':'var(--sp-defense)','speed':'var(--speed)'
};

/* ===== HELPERS ===== */
const extractId = url => { const m = url.match(/\/(\d+)\/$/); return m ? Number(m[1]) : null; };
const getArtwork = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const isFavorite = id => favorites.some(f => f.id === id);

/* ===== NAVEGACIÓN SPA ===== */
function navigateTo(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    document.getElementById(`nav-${pageId}`).classList.add('active');
    if (pageId === 'inicio') loadPokemonList();
    if (pageId === 'favoritos') renderFavorites();
}

/* ===== LISTADO (INICIO) ===== */
async function loadPokemonList() {
    const container = document.getElementById('pokemon-list');
    container.innerHTML = '<p class="empty-msg">Cargando Pokémon...</p>';
    try {
        const res = await fetch(`${API_BASE}/pokemon?limit=20`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        container.innerHTML = '';
        data.results.forEach(item => {
            const id = extractId(item.url);
            container.appendChild(createPokemonCard({ id, name:item.name, image:getArtwork(id) }));
        });
    } catch (e) {
        console.error('loadPokemonList:', e);
        container.innerHTML = '<p class="error-msg">Error al cargar. Revisa la consola (F12).</p>';
    }
}

/* ===== DETALLE (BUSCADOR) ===== */
async function searchPokemon() {
    const query = document.getElementById('search-input').value.trim().toLowerCase();
    const container = document.getElementById('detail-result');
    if (!query) { container.innerHTML = '<p class="error-msg">Ingresa un nombre o número.</p>'; return; }
    container.innerHTML = '<p class="empty-msg">Buscando...</p>';
    try {
        const res = await fetch(`${API_BASE}/pokemon/${query}`);
        if (!res.ok) throw new Error('No encontrado');
        const d = await res.json();
        const img = d.sprites.other['official-artwork'].front_default || d.sprites.front_default || getArtwork(d.id);
        const mainType = d.types[0]?.type.name || 'normal';
        const heroBg = TYPE_COLORS[mainType] || 'var(--secondary-color)';
        const typesHtml = d.types.map(t =>
            `<span class="type-badge" style="background:${TYPE_COLORS[t.type.name]||'#888'}">${t.type.name}</span>`).join('');
        const total = d.stats.reduce((s,st)=>s+st.base_stat,0);
        const fav = isFavorite(d.id);

        container.innerHTML = `
        <div class="detail-card">
            <div class="detail-hero" style="background:radial-gradient(circle at 50% 20%, ${heroBg}cc, ${heroBg})">
                <img src="${img}" alt="${d.name}">
                <h2>${d.name}</h2>
                <div class="types">${typesHtml}</div>
            </div>
            <div class="detail-body">
                <p class="section-title">Estadísticas base</p>
                <div class="stats">${renderStats(d.stats)}</div>
                <div class="total-row"><span>TOTAL</span><strong>${total}</strong></div>
                <button class="btn-action ${fav?'remove':''}" data-fav='{"id":${d.id},"name":"${d.name}","image":"${img}"}'>
                    ${fav ? '★ Quitar de Favoritos' : '☆ Agregar a Favoritos'}
                </button>
            </div>
        </div>`;
    } catch (e) {
        console.error('searchPokemon:', e);
        container.innerHTML = `<p class="error-msg">No se encontró "${query}".</p>`;
    }
}
function handleEnter(e){ if(e.key==='Enter') searchPokemon(); }

/* ===== RENDER DE BARRAS ===== */
function renderStats(stats){
    return stats.map(s => {
        const pct = Math.min((s.base_stat/STAT_MAX)*100, 100);
        const color = STAT_COLORS[s.stat.name] || 'var(--secondary-color)';
        const label = STAT_LABELS[s.stat.name] || s.stat.name;
        return `<div class="stat-item">
            <span class="stat-label">${label}</span>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${pct}%;background:${color}"></div></div>
            <span class="stat-value" style="color:${color}">${s.base_stat}</span>
        </div>`;
    }).join('');
}

/* ===== TARJETAS (LISTADO / FAVORITOS) ===== */
function createPokemonCard(p){
    const fav = isFavorite(p.id);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
        <img src="${p.image}" alt="${p.name}">
        <h3>${p.name}</h3>
        <button class="btn-action ${fav?'remove':''}" data-fav='{"id":${p.id},"name":"${p.name}","image":"${p.image}"}'>
            ${fav ? '★ Quitar' : '☆ Agregar'}
        </button>`;
    return card;
}

/* ===== FAVORITOS ===== */
function toggleFavorite(p){
    const i = favorites.findIndex(f => f.id === p.id);
    i === -1 ? favorites.push(p) : favorites.splice(i,1);
    localStorage.setItem('pokeFavorites', JSON.stringify(favorites));
    // Refrescar la vista activa sin perder el estado del buscador
    const active = document.querySelector('.page.active').id;
    if (active === 'inicio') loadPokemonList();
    else if (active === 'favoritos') renderFavorites();
    else if (active === 'detalle') searchPokemon();
}
function renderFavorites(){
    const c = document.getElementById('favorites-list');
    if (!favorites.length){ c.innerHTML = '<p class="empty-msg">Aún no tienes favoritos. ¡Busca uno!</p>'; return; }
    c.innerHTML = '';
    favorites.forEach(p => c.appendChild(createPokemonCard(p)));
}

/* ★ DELEGACIÓN DE EVENTOS: un solo listener para TODOS los botones ★ */
document.addEventListener('click', e => {
    const btn = e.target.closest('.btn-action[data-fav]');
    if (!btn) return;
    try { toggleFavorite(JSON.parse(btn.dataset.fav)); }
    catch (err){ console.error('data-fav inválido:', err, btn.dataset.fav); }
});

/* ===== INICIO ===== */
document.addEventListener('DOMContentLoaded', loadPokemonList);