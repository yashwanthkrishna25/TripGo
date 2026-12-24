import crypto from "node:crypto";
import express from "express";
import { requireAdmin } from "./connectors.js";
import { addFeedbackItem, deleteFeedbackItem, listFeedbackItems } from "../storage.js";

const router = express.Router();

const ALLOWED_CATEGORIES = new Set([
  "Overall Experience",
  "AI Trip Planner",
  "Booking & Payments",
  "UI/UX Design",
  "Mobile Speed",
]);

function cleanText(val, maxLen = 400) {
  return String(val || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

function summarize(items) {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of items) {
    const rating = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
    if (rating >= 1 && rating <= 5) {
      distribution[rating] += 1;
      sum += rating;
    }
  }
  const totalReviews = items.length;
  const averageRating = totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : 0;
  return { averageRating, totalReviews, distribution };
}

router.get("/", (_req, res) => {
  const reviews = listFeedbackItems();
  res.json({
    ok: true,
    summary: summarize(reviews),
    reviews,
  });
});

router.post("/", (req, res) => {
  const rating = Number(req.body?.rating);
  const name = cleanText(req.body?.name, 80);
  const city = cleanText(req.body?.city, 80);
  const testedCity = cleanText(req.body?.testedCity, 80);
  const comment = cleanText(req.body?.comment, 600);
  const rawCategory = cleanText(req.body?.category, 40);
  const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : "Overall Experience";
  const allowFeature = req.body?.allowFeature !== false;
  const source = cleanText(req.body?.source || "web", 32);

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ ok: false, error: "Rating must be between 1 and 5 stars." });
  }
  if (name.length < 2) {
    return res.status(400).json({ ok: false, error: "Please enter your name (at least 2 characters)." });
  }
  if (comment.length < 5) {
    return res.status(400).json({ ok: false, error: "Please write at least 5 characters in your review." });
  }

  const item = {
    id: cleanText(req.body?.id, 64) || `fb_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    rating: Math.round(rating),
    name,
    city,
    testedCity,
    category,
    comment,
    allowFeature: Boolean(allowFeature),
    source,
    verified: Boolean(req.body?.verified),
    createdAtMs: Date.now(),
  };

  const saved = addFeedbackItem(item);
  const reviews = listFeedbackItems();
  return res.status(201).json({
    ok: true,
    review: saved,
    summary: summarize(reviews),
  });
});

router.delete("/:id", requireAdmin, (req, res) => {
  const removed = deleteFeedbackItem(req.params.id);
  const reviews = listFeedbackItems();
  return res.json({
    ok: true,
    removed,
    summary: summarize(reviews),
  });
});

export default router;
