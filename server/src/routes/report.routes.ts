import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  createReport,
  getReports,
  reviewReport,
} from "../controllers/report.controller.js";

import { reportLimiter } from "../middleware/rateLimit.middleware.js";

const router = Router();

router.post("/arguments/:id/report", authenticate, reportLimiter, createReport);

router.get("/admin/reports", authenticate, getReports);

router.patch("/admin/reports/:id", authenticate, reviewReport);

export default router;
