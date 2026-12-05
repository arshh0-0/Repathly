import { Router } from "express";
import {
  createWorkspace,
  getWorkspace,
  listWorkspaces,
  syncWorkspace,
} from "../controllers/workspaceController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);

router.get("/", listWorkspaces);
router.post("/", createWorkspace);
router.get("/:workspaceId", getWorkspace);
router.put("/:workspaceId/sync", syncWorkspace);

export default router;
