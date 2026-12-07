const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'portafolio.db');
const db = new sqlite3.Database(dbPath);

/*
 * Evidencias del portafolio.
 * Los archivos de video viven en frontend/public/assets/videos/ y NO se
 * versionan en git (ver .gitignore): se copian al servidor con scp después
 * del despliegue. Por eso se mantiene esta lista como fuente de verdad.
 */
const EVIDENCIAS = [
  {
    titulo: 'Evidencia 1: Exploración en AWS',
    descripcion: 'Acceso a la plataforma y configuración de servidor Ubuntu',
    video_url: 'assets/videos/AWSLogin.mp4',
    fecha: '22/09/2026'
  },
  {
    titulo: 'Evidencia 2: Exploración en MS Azure',
    descripcion: 'Acceso a la plataforma y despliegue de infraestructura',
    video_url: 'assets/videos/AzureLogin.mp4',
    fecha: '22/09/2026'
  },
  {
    titulo: 'Evidencia 3: 3.1 Máquinas Virtuales',
    descripcion: 'Creación y configuración de máquinas virtuales en la nube',
    // El nombre real del archivo lleva un espacio: "3.1 VMs.mp4".
    video_url: 'assets/videos/3.1%20VMs.mp4',
    fecha: '06/10/2026'
  }
];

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

  // INSERT OR IGNORE hace el seed idempotente: no duplica ni truena si la
  // fila ya está, y agrega las evidencias nuevas en cada arranque.
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO evidencias (titulo, descripcion, video_url, fecha) VALUES (?, ?, ?, ?)'
  );

  EVIDENCIAS.forEach((ev) => {
    stmt.run([ev.titulo, ev.descripcion, ev.video_url, ev.fecha]);
  });

  stmt.finalize();
});

module.exports = db;
