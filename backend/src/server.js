const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Endpoint para consultar evidencias desde la base de datos
app.get('/api/evidencias', (req, res) => {
  db.all("SELECT * FROM evidencias ORDER BY id ASC", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ evidencias: rows });
  });
});

app.get('/api/status', (req, res) => {
  res.json({ status: "Backend de Cómputo en la Nube activo", timestamp: new Date() });
});

app.listen(PORT, () => {
  console.log(`Backend escuchando en el puerto ${PORT}`);
});