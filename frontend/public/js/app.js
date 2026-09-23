function switchTab(sectionId, e) {
  if (e) e.preventDefault();
  
  // Ocultar todas las secciones
  document.querySelectorAll('.content-section').forEach(sec => sec.classList.add('d-none'));
  
  // Desactivar botones del menú lateral
  document.querySelectorAll('#mainMenu .nav-link').forEach(link => {
    link.classList.remove('active', 'text-white');
    link.classList.add('text-dark');
  });
  
  // Mostrar la sección elegida
  const activeSection = document.getElementById('sec-' + sectionId);
  if (activeSection) {
    activeSection.classList.remove('d-none');
  }
  
  // Resaltar botón seleccionado
  if (e && e.currentTarget) {
    e.currentTarget.classList.add('active', 'text-white');
    e.currentTarget.classList.remove('text-dark');
  }

  // Cargar evidencias si se abre dicha pestaña
  if (sectionId === 'evidencias') {
    cargarEvidencias();
  }
}

async function cargarEvidencias() {
  const container = document.getElementById('evidencias-container');
  container.innerHTML = '<div class="col-12 text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';

  try {
    const res = await fetch('/api/evidencias');
    const data = await res.json();
    
    container.innerHTML = '';
    data.evidencias.forEach(ev => {
      container.innerHTML += `
        <div class="col-md-6">
          <div class="card h-100 shadow-sm border-0">
            <div class="card-body">
              <h5 class="card-title text-primary font-weight-bold">${ev.titulo}</h5>
              <p class="card-text text-muted">${ev.descripcion}</p>
              <video controls preload="metadata" class="w-100 rounded shadow-sm">
                <source src="${ev.video_url}" type="video/mp4">
                Tu navegador no soporta el reproductor de video.
              </video>
              <div class="mt-2 text-end">
                <small class="badge bg-light text-dark border">Fecha: ${ev.fecha}</small>
              </div>
            </div>
          </div>
        </div>
      `;
    });
  } catch (err) {
    container.innerHTML = '<div class="alert alert-danger col-12">Error al consultar el servidor o cargar los datos de la BD.</div>';
  }
}