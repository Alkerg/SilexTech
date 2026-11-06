import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import db from "./src/config/db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());


db.query("SELECT NOW()", (err, res) => {
  if (err) {
    console.error(" Error conectando :", err.message);
  } else {
    console.log(" Conexión exitosa ", res.rows[0].now);
  }
});

app.get("/", (req, res) => {
  res.send("DB FUNCIONANDO ");
});


app.get("/api/categorias", async (req, res) => {
  try {

    const resultado = await db.query("SELECT * FROM categorias");

    res.json(resultado.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


app.get("/api/productos", async (req, res) => {
  try {
    const query = `
      SELECT 
        p.*, 
        c.nombre AS categoria_nombre
      FROM productos p
      LEFT JOIN categorias c ON p.categoria_id = c.id
    `;
    const resultado = await db.query(query);
    res.json(resultado.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend corriendo en http://localhost:${PORT}`);
});