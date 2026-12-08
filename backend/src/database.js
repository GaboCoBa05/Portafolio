const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'portafolio.db');
const db = new sqlite3.Database(dbPath);

/*
 * Evidencias del portafolio.
 * Los archivos de video viven en frontend/public/assets/videos/ y NO se
 * versionan en git (ver .gitignore): se copian al servidor con scp después
 * del despliegue. Por eso se mantiene esta lista como fuente de verdad.
 *
 * `anexos` se guarda como JSON (texto) para poder listar varios enlaces por
 * evidencia sin agregar tablas nuevas.
 */
const EVIDENCIAS = [
  {
    titulo: 'Acceso y exploración de la consola de AWS',
    tema: 'Proveedores de nube · Amazon Web Services',
    descripcion:
      'Inicio de sesión en la consola de AWS y recorrido por los servicios básicos de la cuenta del curso.',
    resultados:
      'Se verificó el acceso con las credenciales institucionales, se identificaron las regiones disponibles y se localizaron los servicios EC2 y S3 dentro de la consola.',
    reflexion:
      'La consola concentra decenas de servicios y la primera dificultad fue entender la jerarquía de la cuenta y las regiones. Antes de crear cualquier recurso hay que saber dónde se está creando.',
    anexos: JSON.stringify([
      { etiqueta: 'Video de la sesión', url: 'assets/videos/AWSLogin.mp4' }
    ]),
    video_url: 'assets/videos/AWSLogin.mp4',
    fecha: '22/09/2026'
  },
  {
    titulo: 'Acceso y exploración del portal de Microsoft Azure',
    tema: 'Proveedores de nube · Microsoft Azure',
    descripcion:
      'Inicio de sesión en el portal de Azure y revisión de la suscripción y los recursos disponibles.',
    resultados:
      'Se ingresó al portal, se revisó la suscripción activa y se ubicaron los servicios equivalentes a los de AWS: máquinas virtuales, redes y grupos de recursos.',
    reflexion:
      'Los conceptos son los mismos que en AWS, pero Azure los organiza por grupos de recursos. Comparar ambos portales dejó claro que la nube es un modelo de servicio, no un producto de una sola empresa.',
    anexos: JSON.stringify([
      { etiqueta: 'Video de la sesión', url: 'assets/videos/AzureLogin.mp4' }
    ]),
    video_url: 'assets/videos/AzureLogin.mp4',
    fecha: '22/09/2026'
  },
  {
    titulo: 'Infraestructura local con tres máquinas virtuales',
    tema: 'Virtualización · Laboratorio local',
    descripcion:
      'Montaje de un laboratorio local con tres máquinas virtuales para practicar instalación, configuración y comunicación entre sistemas.',
    resultados:
      'Las tres máquinas quedaron creadas y conectadas dentro del laboratorio local: se definió el sistema operativo, la memoria y el almacenamiento de cada una, y se verificó la comunicación entre ellas.',
    reflexion:
      'Trabajar con virtualización local deja ver todo lo que un proveedor de nube administra por ti: la red, el almacenamiento y el ciclo de vida de cada máquina los tuve que resolver a mano.',
    anexos: JSON.stringify([
      { etiqueta: 'Video de la práctica', url: 'assets/videos/3.1%20VMs.mp4' }
    ]),
    video_url: 'assets/videos/3.1%20VMs.mp4',
    fecha: '06/10/2026'
  }
];

// Columnas agregadas después de la primera versión del esquema. SQLite no
// permite ADD COLUMN NOT NULL sin valor por defecto, así que se usa TEXT.
const COLUMNAS_NUEVAS = [
  { nombre: 'tema', definicion: "TEXT NOT NULL DEFAULT ''" },
  { nombre: 'resultados', definicion: "TEXT NOT NULL DEFAULT ''" },
  { nombre: 'reflexion', definicion: "TEXT NOT NULL DEFAULT ''" },
  { nombre: 'anexos', definicion: "TEXT NOT NULL DEFAULT '[]'" }
];

function sembrar() {
  // UPSERT: la primera vez inserta, las siguientes actualiza el contenido sin
  // duplicar. Así el seed es idempotente y se puede reescribir cada arranque.
  const stmt = db.prepare(`
    INSERT INTO evidencias (titulo, tema, descripcion, resultados, reflexion, anexos, video_url, fecha)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(video_url) DO UPDATE SET
      titulo = excluded.titulo,
      tema = excluded.tema,
      descripcion = excluded.descripcion,
      resultados = excluded.resultados,
      reflexion = excluded.reflexion,
      anexos = excluded.anexos,
      fecha = excluded.fecha
  `);

  EVIDENCIAS.forEach((ev) => {
    stmt.run([
      ev.titulo,
      ev.tema,
      ev.descripcion,
      ev.resultados,
      ev.reflexion,
      ev.anexos,
      ev.video_url,
      ev.fecha
    ]);
  });

  stmt.finalize();
}

function migrar(callback) {
  db.all('PRAGMA table_info(evidencias)', (err, columnas) => {
    if (err) return callback(err);

    const existentes = new Set(columnas.map((c) => c.name));
    const faltantes = COLUMNAS_NUEVAS.filter((c) => !existentes.has(c.nombre));
    if (faltantes.length === 0) return callback();

    // En serie: cada ALTER espera al anterior antes de continuar.
    let i = 0;
    const siguiente = () => {
      if (i >= faltantes.length) return callback();
      const { nombre, definicion } = faltantes[i++];
      db.run(`ALTER TABLE evidencias ADD COLUMN ${nombre} ${definicion}`, (e) => {
        if (e) return callback(e);
        siguiente();
      });
    };
    siguiente();
  });
}

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS evidencias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      video_url TEXT NOT NULL,
      fecha TEXT NOT NULL
    )
  `);

  // Índice único creado aparte del CREATE TABLE para que también aplique
  // sobre bases de datos que ya existían antes de este cambio.
  db.run(
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_evidencias_video_url ON evidencias(video_url)'
  );

  // La migración corre después de crear la tabla y antes de sembrar.
  migrar((err) => {
    if (err) {
      console.error('[database] No se pudo migrar el esquema:', err.message);
      return;
    }
    sembrar();
  });
});

module.exports = db;
