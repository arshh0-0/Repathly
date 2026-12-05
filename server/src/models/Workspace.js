import mongoose from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: String,
      required: [true, "workspaceId is required."],
      unique: true,
      trim: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "ownerId is required."],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Workspace title is required."],
      trim: true,
      maxlength: [200, "Title must be at most 200 characters."],
    },
    program: {
      type: String,
      default: "",
      trim: true,
      maxlength: [200, "Program must be at most 200 characters."],
    },
    deadline: {
      type: String,
      default: "",
      trim: true,
      maxlength: [40, "Deadline must be at most 40 characters."],
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      default: {},
    },
    revision: {
      type: Number,
      required: true,
      default: 1,
      min: [1, "Revision must be at least 1."],
    },
    lastSyncedBy: {
      type: String,
      default: "",
      trim: true,
      maxlength: [120, "lastSyncedBy must be at most 120 characters."],
    },
  },
  {
    timestamps: true,
  },
);

const Workspace = mongoose.model("Workspace", workspaceSchema);

export default Workspace;
