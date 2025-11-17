import "dotenv/config";
import express from "express";
import crypto from "crypto";
import { pool } from "./db.js";
import { buildItems, generateCombinations } from "./combo.js";
import { GenerateSchema } from "./schemas.js";

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));

app.post("/generate", async (req, res) => {
  const parsed = GenerateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({
      error: "Validation failed",
      details: parsed.error.issues.map(i => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }

  const { items: itemCountsArr, length } = parsed.data;

  const allItems = buildItems(itemCountsArr);
  console.log('allItems: ', allItems)

  const combosArr = generateCombinations(itemCountsArr, length);
  console.log('finally combos: ', combosArr)

  if (combosArr.length === 0) return res.status(200).json({ id: null, combination: [] });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (allItems.length) {
      const values = allItems.map(i => [i.code, i.prefix, i.typeIndex, i.seqNum]);
      // console.log('values: ', values)
      const sql = `
        INSERT INTO items (code, prefix, type_index, seq_num)
        VALUES ?
        ON DUPLICATE KEY UPDATE
          prefix = VALUES(prefix),
          type_index = VALUES(type_index),
          seq_num = VALUES(seq_num)
      `;
      await conn.query(sql, [values]);
    }

    const [resp] = await conn.query(
      "INSERT INTO responses (request_body) VALUES (?)",
      [JSON.stringify({ items: itemCountsArr, length })]
    );
    const responseId = resp.insertId;

    const comboRows = combosArr.map(comboArr => {
      const json = JSON.stringify(comboArr);
      const hash = crypto.createHash("sha256").update(`${responseId}|${json}`).digest("hex");
      return [responseId, json, hash];
    });

    const comboSql = `
      INSERT INTO combinations (response_id, items_json, hash)
      VALUES ?
      ON DUPLICATE KEY UPDATE response_id = response_id
    `;
    await conn.query(comboSql, [comboRows]);

    await conn.commit();
    return res.status(201).json({ id: responseId, combination: combosArr });
  } catch (e) {
    try { await conn.rollback(); } catch { }
    console.error(e);
    return res.status(500).json({ error: "Transaction failed" });
  } finally {
    conn.release();
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API running at http://localhost:${port}`));
