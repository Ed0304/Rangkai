import { Router } from "express";

export const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true });
});

router.get("/profile", (_req, res) => {
  res.json({name:"John Doe", email: "john.doe@example.com"}); //Placeholder
});

router.post("/register", (_req, res) =>{
  res.json({message:"Account registered successfully"}) //Alert messages
});