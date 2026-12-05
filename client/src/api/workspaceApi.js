import api from "./axios";

export async function fetchWorkspaces() {
  const response = await api.get("/workspaces");
  return response.data.workspaces || [];
}

export async function createWorkspaceApi({
  title,
  program,
  deadline,
  data,
  deviceId,
}) {
  const response = await api.post("/workspaces", {
    title,
    program,
    deadline,
    data,
    deviceId,
  });
  return response.data.workspace;
}

export async function fetchWorkspaceById(workspaceId) {
  const response = await api.get(`/workspaces/${encodeURIComponent(workspaceId)}`);
  return response.data.workspace;
}

export async function syncWorkspaceApi(
  workspaceId,
  { baseRevision, data, deviceId, title, program, deadline },
) {
  const response = await api.put(
    `/workspaces/${encodeURIComponent(workspaceId)}/sync`,
    {
      baseRevision,
      data,
      deviceId,
      title,
      program,
      deadline,
    },
  );
  return response.data.workspace;
}
