import express, { Express, Request, Response } from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import { router } from "./routes";

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;

app.use(cors(
  {
    origin: "http://localhost:3000", // TODO: Change when deploying to production
  }
));
app.use(cookieParser());
app.use(express.json());
app.use("/api", router);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
