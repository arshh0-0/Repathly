import crypto from "node:crypto";
import { AppError } from "../middleware/errorHandler.js";
import {
  validateWorkspaceCreate,
  validateWorkspaceSync,
} from "../middleware/validateRequest.js";
import Workspace from "../models/Workspace.js";

function formatWorkspace(doc) {
  return {
    workspaceId: doc.workspaceId,
    ownerId: doc.ownerId.toString(),
    title: doc.title,
    program: doc.program || "",
    deadline: doc.deadline || "",
    data: doc.data,
    revision: doc.revision,
    lastSyncedBy: doc.lastSyncedBy || "",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function generateWorkspaceId(title) {
  const slug = String(title || "workspace")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 20);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `ws-${slug || "app"}-${suffix}`;
}

export async function listWorkspaces(req, res, next) {
  try {
    const workspaces = await Workspace.find({ ownerId: req.user.id }).sort({
      updatedAt: -1,
    });
    return res.status(200).json({
      status: "success",
      workspaces: workspaces.map(formatWorkspace),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createWorkspace(req, res, next) {
  try {
    const { workspaceId, title, program, deadline, data, deviceId } =
      req.body || {};
    validateWorkspaceCreate({ title, data });

    const finalWorkspaceId =
      typeof workspaceId === "string" && workspaceId.trim()
        ? workspaceId.trim()
        : generateWorkspaceId(title);

    const workspace = await Workspace.create({
      workspaceId: finalWorkspaceId,
      ownerId: req.user.id,
      title: title.trim(),
      program: typeof program === "string" ? program.trim() : "",
      deadline: typeof deadline === "string" ? deadline.trim() : "",
      data: data || {},
      revision: 1,
      lastSyncedBy: typeof deviceId === "string" ? deviceId.trim() : "",
    });

    return res.status(201).json({
      status: "success",
      workspace: formatWorkspace(workspace),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getWorkspace(req, res, next) {
  try {
    const { workspaceId } = req.params;
    const workspace = await Workspace.findOne({ workspaceId });

    if (!workspace) {
      return next(new AppError("Workspace not found.", 404));
    }

    if (workspace.ownerId.toString() !== req.user.id) {
      return next(new AppError("Access denied for this workspace.", 403));
    }

    return res.status(200).json({
      status: "success",
      workspace: formatWorkspace(workspace),
    });
  } catch (error) {
    return next(error);
  }
}

export async function syncWorkspace(req, res, next) {
  try {
    const { workspaceId } = req.params;
    const { baseRevision, data, deviceId, title, program, deadline } =
      req.body || {};

    validateWorkspaceSync({ baseRevision, data, deviceId });

    const updateFields = {
      data,
      lastSyncedBy: typeof deviceId === "string" ? deviceId.trim() : "",
    };
    if (typeof title === "string" && title.trim().length >= 2) {
      updateFields.title = title.trim();
    }
    if (typeof program === "string") {
      updateFields.program = program.trim();
    }
    if (typeof deadline === "string") {
      updateFields.deadline = deadline.trim();
    }

    const updated = await Workspace.findOneAndUpdate(
      {
        workspaceId,
        ownerId: req.user.id,
        revision: baseRevision,
      },
      {
        $set: updateFields,
        $inc: { revision: 1 },
      },
      { new: true },
    );

    if (updated) {
      return res.status(200).json({
        status: "success",
        workspace: formatWorkspace(updated),
      });
    }

    // Distinguish missing workspace, ownership mismatch, and revision conflict
    const existing = await Workspace.findOne({ workspaceId });
    if (!existing) {
      return next(new AppError("Workspace not found.", 404));
    }
    if (existing.ownerId.toString() !== req.user.id) {
      return next(new AppError("Access denied for this workspace.", 403));
    }

    return res.status(409).json({
      status: "conflict",
      message: "Revision mismatch: cloud state has been updated.",
      serverSnapshot: formatWorkspace(existing),
    });
  } catch (error) {
    return next(error);
  }
}
