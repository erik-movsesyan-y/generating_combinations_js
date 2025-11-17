import mysql from "mysql2/promise";

export const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "combos_user",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "combos",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});
