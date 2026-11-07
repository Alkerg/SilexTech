import express from "express";
import cors from "cors";
import environment from "./src/config/env.js";
import db from "./src/config/db.js";
import routes from "./src/routes/index.js";

const app = express();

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
app.listen(environment.PORT, () => {
  console.log(`Backend corriendo en http://localhost:${environment.PORT}`);
});
