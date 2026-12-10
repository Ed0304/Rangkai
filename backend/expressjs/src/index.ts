import express, { Express, Request, Response } from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import { router } from "./routes";

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 4000;

app.use(cors(
  {
    origin: "http://localhost:3000", // TODO: Change when deploying to production
  }
));
app.use(cookieParser());
app.use(express.json());
app.use("/api", router);

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Fail loudly instead of exiting silently when the port cannot be bound.
server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the other process or set PORT to a free port.`,
    );
  } else {
    console.error("Server failed to start:", err.message);
  }
  process.exit(1);
});
