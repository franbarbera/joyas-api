import express from "express";
import { pool } from "./db.js";
import "dotenv/config.js";

const app = express();

app.use(async (req, res, next) => {
  try {
    await pool.query(
      "INSERT INTO reports (route, method, occurred_at) VALUES ($1, $2, NOW())",
      [req.path, req.method]
    );
  } catch (e) {
    console.log("Error registrando reporte:", e.message);
  }
  next();
});

app.get("/joyas", async (req, res) => {
  try {
    const { limits = 10, page = 1, order_by = "id_ASC" } = req.query;

    const [campo, orden] = order_by.split("_");

    const offset = (page - 1) * limits;

    const joyas = await pool.query(
      `SELECT * FROM inventario ORDER BY ${campo} ${orden} LIMIT $1 OFFSET $2`,
      [limits, offset]
    );

    res.json({
      total: joyas.rowCount,
      page,
      limits,
      _links: {
        self: `/joyas?limits=${limits}&page=${page}&order_by=${order_by}`,
        next: `/joyas?limits=${limits}&page=${
          Number(page) + 1
        }&order_by=${order_by}`,
        prev: `/joyas?limits=${limits}&page=${
          page > 1 ? Number(page) - 1 : 1
        }&order_by=${order_by}`,
      },
      data: joyas.rows,
    });
  } catch (e) {
    res.status(500).json({ error: "Error en /joyas" });
  }
});

app.get("/joyas/filtros", async (req, res) => {
  try {
    const { precio_min, precio_max, categoria, metal } = req.query;

    let filtros = [];
    let valores = [];

    if (precio_min) {
      valores.push(precio_min);
      filtros.push(`precio >= $${valores.length}`);
    }
    if (precio_max) {
      valores.push(precio_max);
      filtros.push(`precio <= $${valores.length}`);
    }
    if (categoria) {
      valores.push(categoria);
      filtros.push(`categoria = $${valores.length}`);
    }
    if (metal) {
      valores.push(metal);
      filtros.push(`metal = $${valores.length}`);
    }

    const consulta = `SELECT * FROM inventario ${
      filtros.length ? "WHERE " + filtros.join(" AND ") : ""
    };`;

    const result = await pool.query(consulta, valores);

    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: "Error en /joyas/filtros" });
  }
});

app.listen(3000, () => console.log("Servidor escuchando en puerto 3000"));
