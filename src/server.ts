import express from "express";
import path from "node:path";
import { config } from "./config";
import { buildRouter } from "./routes";
import { startScheduler } from "./scheduler";
import { cors } from "./cors";          // ← add

const app = express();

app.use(cors);                          // ← add, must be first
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));
app.use(buildRouter());

startScheduler();

app.listen(config.port, () => {
  console.log(`linkedin-poster running at http://localhost:${config.port}`);
});
