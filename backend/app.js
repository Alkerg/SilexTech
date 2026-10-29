import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { supabase } from "./src/supabase.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("DB FUNCIONANDO- :VVVV");
});

app.get("/api/categorias", async (req, res) => {
  const { data, error } = await supabase
    .from("categorias")
    .select("*");

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.get("/api/productos", async (req, res) => {
  const { data, error } = await supabase
    .from("productos")
    .select("*, categorias(nombre)");

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.listen(PORT, () => {
  console.log(`Backend corriendo en http://localhost:${PORT}`);
});