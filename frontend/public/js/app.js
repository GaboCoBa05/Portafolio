const SECCIONES = [
  'portada',
  'sobre-mi',
  'introduccion',
  'objetivos',
  'evidencias',
  'arquitectura',
  'conclusiones',
  'anexos'
];
const SECCION_INICIAL = 'portada';

const CLAVE_TEMA = 'portafolio-tema';
const MODOS = ['claro', 'oscuro'];
const ACENTOS = ['azul', 'verde', 'violeta', 'cobre', 'rosa'];
const COLOR_BARRA = {
  azul: '#18316b',
  verde: '#0f5f57',
  violeta: '#4b2d7f',
  cobre: '#8a4a1f',
  rosa: '#7a1f4d'
};

let evidenciasCache = null;

/* Elementos que entran escalonados al abrir una sección. */
const SELECTOR_REVEAL = [
  '.hero > *',
  '.datos-card',
  '.toc-card',
  '.toc li',
  '.section-head',
  '.prose > p',
  '.step',
  '.about-id',
  '.about-body',
  '.path-card',
  '.obj-general',
  '.obj-list li',
  '.table-wrap',
  '.flow',
  '.stack-card',
  '.mini-card',
  '.conclusion',
  '.nota',
  '#evidencias-container .col-lg-6'
].join(',');

function prefiereMenosMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* Animación de entrada: aplica opacidad cero y luego revela en cascada. */
function animarSeccion(seccion) {
  if (!seccion || prefiereMenosMovimiento()) return;
  const nodos = Array.from(seccion.querySelectorAll(SELECTOR_REVEAL));

  nodos.forEach((nodo, i) => {
    nodo.classList.remove('is-visible');
    nodo.classList.add('reveal');
    nodo.style.setProperty('--d', Math.min(i, 12) * 55 + 'ms');
    void nodo.offsetWidth;
  });

  requestAnimationFrame(() => {
    nodos.forEach((nodo) => nodo.classList.add('is-visible'));
  });
}

/* Las cifras de la portada cuentan hacia arriba una sola vez. */
function animarCifras() {
  document.querySelectorAll('.hero-stats dt').forEach((dt) => {
    const destino = parseInt(dt.dataset.cifra || dt.textContent.trim(), 10);
    if (Number.isNaN(destino)) return;
    dt.dataset.cifra = String(destino);

    if (prefiereMenosMovimiento()) {
      dt.textContent = String(destino);
      return;
    }

    const inicio = performance.now();
    const duracion = 850;
    function paso(ahora) {
      const t = Math.min(1, (ahora - inicio) / duracion);
      const avance = 1 - Math.pow(1 - t, 3);
      dt.textContent = String(Math.round(destino * avance));
      if (t < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  });
}

/* ---------- Tema: modo claro/oscuro y color de acento ---------- */

function leerTemaGuardado() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_TEMA) || '{}');
  } catch (err) {
    return {};
  }
}

function temaActual() {
  const raiz = document.documentElement;
  return {
    modo: MODOS.includes(raiz.dataset.modo) ? raiz.dataset.modo : 'claro',
    acento: ACENTOS.includes(raiz.dataset.acento) ? raiz.dataset.acento : 'azul'
  };
}

function sincronizarControlesTema() {
  const { modo, acento } = temaActual();
  document.querySelectorAll('[data-modo]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.modo === modo));
  });
  document.querySelectorAll('[data-acento]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.acento === acento));
  });
}

function aplicarTema(modo, acento, guardar = true) {
  const raiz = document.documentElement;
  if (!MODOS.includes(modo)) modo = 'claro';
  if (!ACENTOS.includes(acento)) acento = 'azul';

  raiz.dataset.modo = modo;
  raiz.dataset.acento = acento;
  raiz.setAttribute('data-bs-theme', modo === 'oscuro' ? 'dark' : 'light');

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', modo === 'oscuro' ? '#0b1220' : COLOR_BARRA[acento]);

  if (guardar) {
    try {
      localStorage.setItem(CLAVE_TEMA, JSON.stringify({ modo, acento }));
    } catch (err) {
      /* Modo privado sin almacenamiento: el tema dura solo la sesión. */
    }
  }

  sincronizarControlesTema();
}

function iniciarTema() {
  const fab = document.getElementById('theme-fab');
  const panel = document.getElementById('theme-panel');
  if (!fab || !panel) return;

  const actual = temaActual();
  aplicarTema(actual.modo, actual.acento, false);

  const abrir = (visible) => {
    panel.hidden = !visible;
    fab.setAttribute('aria-expanded', String(visible));
    if (visible) {
      const activo = panel.querySelector('[aria-pressed="true"]') || panel.querySelector('button');
      if (activo) activo.focus({ preventScroll: true });
    }
  };

  fab.addEventListener('click', () => abrir(panel.hidden));
  const cerrar = document.getElementById('theme-close');
  if (cerrar) cerrar.addEventListener('click', () => { abrir(false); fab.focus(); });

  panel.addEventListener('click', (ev) => {
    const boton = ev.target.closest('button[data-modo], button[data-acento]');
    if (!boton) return;
    const tema = temaActual();
    aplicarTema(boton.dataset.modo || tema.modo, boton.dataset.acento || tema.acento);
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !panel.hidden) { abrir(false); fab.focus(); }
  });

  document.addEventListener('click', (ev) => {
    if (!panel.hidden && !ev.target.closest('.theme-ui')) abrir(false);
  });

  // Si el usuario nunca eligió, sigue el tema del sistema operativo.
  const sistema = window.matchMedia('(prefers-color-scheme: dark)');
  if (sistema.addEventListener) {
    sistema.addEventListener('change', (ev) => {
      if (leerTemaGuardado().modo) return;
      aplicarTema(ev.matches ? 'oscuro' : 'claro', temaActual().acento, false);
    });
  }
}

/* Cambia de sección, actualiza el menú y el hash de la URL. */
function switchTab(sectionId, e) {
  if (e) e.preventDefault();
  if (!SECCIONES.includes(sectionId)) sectionId = SECCION_INICIAL;

  document.querySelectorAll('.content-section').forEach((sec) => sec.classList.add('d-none'));

  const activa = document.getElementById('sec-' + sectionId);
  if (activa) activa.classList.remove('d-none');

  animarSeccion(activa);
  if (sectionId === 'portada') animarCifras();

  document.querySelectorAll('#mainMenu .nav-link').forEach((link) => {
    const esActiva = link.dataset.section === sectionId;
    link.classList.toggle('active', esActiva);
    if (esActiva) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });

  if (sectionId === 'evidencias') cargarEvidencias();

  if (location.hash.slice(1) !== sectionId) {
    history.replaceState(null, '', '#' + sectionId);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* Lee el hash actual y muestra esa sección (permite recargar sin perderla). */
function seccionDesdeHash() {
  const id = location.hash.replace('#', '');
  return SECCIONES.includes(id) ? id : SECCION_INICIAL;
}

function escaparHtml(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

/* Los anexos se guardan en la base como JSON; si viene mal, no rompe la vista. */
function anexosDe(evidencia) {
  try {
    const lista = JSON.parse(evidencia.anexos || '[]');
    return Array.isArray(lista) ? lista : [];
  } catch (err) {
    return [];
  }
}

/* Contador de evidencias junto al enlace del menú. */
function actualizarContador(total) {
  const badge = document.getElementById('ev-count');
  if (!badge) return;
  badge.textContent = total;
  badge.hidden = total < 1;
}

/* Píldora de estado que consulta /api/status. */
function pintarEstadoApi(ok, texto) {
  const pill = document.getElementById('api-status');
  if (!pill) return;
  pill.dataset.state = ok ? 'ok' : 'error';
  const etiqueta = pill.querySelector('.api-text');
  if (etiqueta) etiqueta.textContent = texto;
}

async function verificarApi() {
  try {
    const res = await fetch('/api/status', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    pintarEstadoApi(true, 'API en línea');
  } catch (err) {
    pintarEstadoApi(false, 'API sin respuesta');
  }
}

/* Deja las evidencias listas para que la sección abra al instante. */
async function precargarEvidencias() {
  try {
    const res = await fetch('/api/evidencias');
    if (!res.ok) return;
    const data = await res.json();
    evidenciasCache = data.evidencias || [];
    actualizarContador(evidenciasCache.length);
  } catch (err) {
    /* La sección de evidencias muestra su propio error al abrirse. */
  }
}

async function cargarEvidencias(forzar = false) {
  const container = document.getElementById('evidencias-container');
  if (!container) return;

  if (evidenciasCache && !forzar) {
    pintarEvidencias(evidenciasCache, container);
    return;
  }

  container.innerHTML = `
    <div class="col-12 text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Cargando evidencias...</span>
      </div>
      <p class="text-muted small mt-3 mb-0">Consultando la base de datos...</p>
    </div>`;

  try {
    const res = await fetch('/api/evidencias');
    if (!res.ok) throw new Error('Respuesta HTTP ' + res.status);

    const data = await res.json();
    evidenciasCache = data.evidencias || [];
    actualizarContador(evidenciasCache.length);
    pintarEvidencias(evidenciasCache, container);
  } catch (err) {
    console.error('Error al cargar evidencias:', err);
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span><i class="bi bi-exclamation-triangle me-2"></i>No se pudo consultar el servidor o los datos de la base.</span>
          <button class="btn btn-sm btn-outline-danger" type="button" onclick="cargarEvidencias(true)">Reintentar</button>
        </div>
      </div>`;
  }
}

function pintarEvidencias(evidencias, container) {
  if (evidencias.length === 0) {
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-info mb-0">Aún no hay evidencias registradas en la base de datos.</div>
      </div>`;
    return;
  }

  // Una tarjeta por registro: agregar un video en la BD basta para que
  // aparezca aquí sin tocar el HTML.
  container.innerHTML = evidencias.map((ev, i) => {
    const anexos = anexosDe(ev);
    const resultados = ev.resultados ? `
      <div class="ev-block">
        <h4>Resultados obtenidos</h4>
        <p>${escaparHtml(ev.resultados)}</p>
      </div>` : '';
    const reflexion = ev.reflexion ? `
      <blockquote class="ev-reflexion">${escaparHtml(ev.reflexion)}</blockquote>` : '';
    const tema = ev.tema ? `
      <p class="ev-tema"><i class="bi bi-cloud"></i> ${escaparHtml(ev.tema)}</p>` : '';
    const enlaces = anexos.length
      ? anexos.map((a) => `
        <a href="${escaparHtml(a.url)}" target="_blank" rel="noopener">
          <i class="bi bi-paperclip"></i> ${escaparHtml(a.etiqueta || 'Anexo')}
        </a>`).join('')
      : '';

    return `
    <div class="col-lg-6">
      <article class="card h-100 border-0">
        <div class="card-body d-flex flex-column">
          <span class="ev-index">Evidencia ${String(i + 1).padStart(2, '0')}</span>
          ${tema}
          <h3 class="ev-title">${escaparHtml(ev.titulo)}</h3>
          <p class="ev-desc">${escaparHtml(ev.descripcion)}</p>
          ${resultados}
          ${reflexion}
          <video controls playsinline preload="metadata" class="mt-auto">
            <source src="${escaparHtml(ev.video_url)}" type="video/mp4">
            Tu navegador no soporta el reproductor de video.
          </video>
          ${enlaces ? `<div class="ev-anexos">${enlaces}</div>` : ''}
          <div class="ev-footer">
            <span class="ev-date"><i class="bi bi-calendar3"></i> ${escaparHtml(ev.fecha)}</span>
            <a class="text-decoration-none small" href="${escaparHtml(ev.video_url)}" target="_blank" rel="noopener">
              <i class="bi bi-box-arrow-up-right me-1"></i>Abrir video
            </a>
          </div>
        </div>
      </article>
    </div>`;
  }).join('');

  const seccion = document.getElementById('sec-evidencias');
  if (seccion && !seccion.classList.contains('d-none')) animarSeccion(seccion);
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#mainMenu .nav-link').forEach((link) => {
    link.addEventListener('click', (e) => switchTab(link.dataset.section, e));
  });

  window.addEventListener('hashchange', () => switchTab(seccionDesdeHash()));

  iniciarTema();
  switchTab(seccionDesdeHash());
  verificarApi();
  precargarEvidencias();
});
