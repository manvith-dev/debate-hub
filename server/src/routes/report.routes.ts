import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  createReport,
  getReports,
  reviewReport,
} from "../controllers/report.controller.js";

const router = Router();

router.post("/arguments/:id/report", authenticate, createReport);

router.get("/admin/reports", authenticate, getReports);

router.patch("/admin/reports/:id", authenticate, reviewReport);

export default router;
