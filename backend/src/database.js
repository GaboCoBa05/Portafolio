const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'portafolio.db');
const db = new sqlite3.Database(dbPath);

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

  // Insertar las evidencias iniciales con tus videos reales
  db.get("SELECT COUNT(*) as count FROM evidencias", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare("INSERT INTO evidencias (titulo, descripcion, video_url, fecha) VALUES (?, ?, ?, ?)");
      stmt.run("Evidencia 1: Exploración en AWS", "Acceso a la plataforma y configuración de servidor Ubuntu", "assets/videos/AWSLogin.mp4", "22/09/2026");
      stmt.run("Evidencia 2: Exploración en MS Azure", "Acceso a la plataforma y despliegue de infraestructura", "assets/videos/AzureLogin.mp4", "22/09/2026");
      stmt.finalize();
    }
  });
});

module.exports = db;