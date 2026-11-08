import express from "express";
import cors from "cors";
import environment from "./src/config/env.js";
import db from "./src/config/db.js";
import routes from "./src/routes/index.js";
import helmet from 'helmet'
import morgan from 'morgan'

const app = express();

// Uso de middlewares
app.use(cors()); // Permite acceso publico al frontend
app.use(helmet()) // Proteccion de headers HTTP
app.use(morgan('dev')) // Registro de peticiones en consola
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
app.listen(environment.PORT, () => {
  console.log(`Backend corriendo en http://localhost:${environment.PORT}`);
});
