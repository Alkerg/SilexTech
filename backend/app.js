import "dotenv/config";
import express from "express";
import cors from "cors";
import db from "./src/config/db.js";
import routes from "./src/routes/index.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Uso de middlewares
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

// Enlace de routers
app.use("/api", routes);


// Ejecución de la aplicacións
app.listen(PORT, () => {
  console.log(`Backend corriendo en http://localhost:${PORT}`);
});
