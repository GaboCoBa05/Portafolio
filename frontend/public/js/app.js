const SECCIONES = [
  'portada',
  'introduccion',
  'objetivos',
  'evidencias',
  'arquitectura',
  'conclusiones',
  'anexos'
];
const SECCION_INICIAL = 'portada';

let evidenciasCache = null;

/* Cambia de sección, actualiza el menú y el hash de la URL. */
function switchTab(sectionId, e) {
  if (e) e.preventDefault();
  if (!SECCIONES.includes(sectionId)) sectionId = SECCION_INICIAL;

  document.querySelectorAll('.content-section').forEach((sec) => sec.classList.add('d-none'));

  const activa = document.getElementById('sec-' + sectionId);
  if (activa) activa.classList.remove('d-none');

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
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#mainMenu .nav-link').forEach((link) => {
    link.addEventListener('click', (e) => switchTab(link.dataset.section, e));
  });

  window.addEventListener('hashchange', () => switchTab(seccionDesdeHash()));

  switchTab(seccionDesdeHash());
  verificarApi();
  precargarEvidencias();
});
