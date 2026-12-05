import {
  ESSAY_PROMPTS,
  normalizeScholarshipData,
} from "../constants/workspaceConstants";

export function computeSectionProgress(rawData) {
  const data = normalizeScholarshipData(rawData);
  const profileFields = [
    data.profile.fullName,
    data.profile.contactEmail,
    data.profile.phone,
    data.profile.university,
    data.profile.program,
    data.profile.location,
  ];
  const profileCompleted = profileFields.filter((v) => String(v || "").trim().length > 0).length;

  const academicFields = [
    data.academics.gpa,
    data.academics.gpaScale,
    data.academics.graduationYear,
    data.academics.degreeLevel,
    data.academics.honors,
  ];
  const academicsCompleted = academicFields.filter((v) => String(v || "").trim().length > 0).length;

  const essayFields = [
    data.essay.prompt,
    data.essay.essayTitle,
    data.essay.response && data.essay.response.trim().length >= 40 ? data.essay.response : "",
  ];
  const essayCompleted = essayFields.filter((v) => String(v || "").trim().length > 0).length;

  const checklistChecks = [
    data.checklist.transcriptReady,
    Number(data.checklist.recommendationsCount) > 0,
    data.checklist.idVerified,
    data.checklist.financialAidStatement,
    data.checklist.portfolioAttached,
    data.checklist.finalAttestation,
  ];
  const checklistCompleted = checklistChecks.filter(Boolean).length;

  const sections = {
    profile: {
      completed: profileCompleted,
      total: profileFields.length,
      percent: Math.round((profileCompleted / profileFields.length) * 100),
    },
    academics: {
      completed: academicsCompleted,
      total: academicFields.length,
      percent: Math.round((academicsCompleted / academicFields.length) * 100),
    },
    essay: {
      completed: essayCompleted,
      total: essayFields.length,
      percent: Math.round((essayCompleted / essayFields.length) * 100),
    },
    checklist: {
      completed: checklistCompleted,
      total: checklistChecks.length,
      percent: Math.round((checklistCompleted / checklistChecks.length) * 100),
    },
  };

  const totalCompleted =
    profileCompleted + academicsCompleted + essayCompleted + checklistCompleted;
  const totalFields =
    profileFields.length +
    academicFields.length +
    essayFields.length +
    checklistChecks.length;

  return {
    sections,
    totalCompleted,
    totalFields,
    overallPercent: Math.round((totalCompleted / totalFields) * 100),
  };
}

export function formatTimestamp(isoString) {
  if (!isoString) return "Not yet synced";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function countWords(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function computeSnapshotDiffs(localData, cloudData) {
  if (!localData || !cloudData) return [];

  const fields = [
    { section: "Applicant Profile", label: "Full Name", path: ["profile", "fullName"] },
    { section: "Applicant Profile", label: "Contact Email", path: ["profile", "contactEmail"] },
    { section: "Applicant Profile", label: "University", path: ["profile", "university"] },
    { section: "Applicant Profile", label: "Major / Program", path: ["profile", "program"] },
    { section: "Academic Details", label: "GPA", path: ["academics", "gpa"] },
    { section: "Academic Details", label: "Academic Honors", path: ["academics", "honors"] },
    { section: "Statement of Purpose", label: "Essay Title", path: ["essay", "essayTitle"] },
    { section: "Statement of Purpose", label: "Statement Body", path: ["essay", "response"] },
    { section: "Supporting Checklist", label: "Transcript Ready", path: ["checklist", "transcriptReady"] },
    { section: "Supporting Checklist", label: "Recommendations", path: ["checklist", "recommendationsCount"] },
    { section: "Supporting Checklist", label: "Financial Aid Statement", path: ["checklist", "financialAidStatement"] },
    { section: "Supporting Checklist", label: "Final Attestation", path: ["checklist", "finalAttestation"] },
  ];

  return fields
    .map((f) => {
      const localVal = localData[f.path[0]]?.[f.path[1]];
      const cloudVal = cloudData[f.path[0]]?.[f.path[1]];
      const formatVal = (v) => {
        if (typeof v === "boolean") return v ? "Completed" : "Incomplete";
        if (v === "" || v === null || v === undefined) return "—";
        return String(v);
      };
      const localText = formatVal(localVal);
      const cloudText = formatVal(cloudVal);
      return {
        ...f,
        localText,
        cloudText,
        isDifferent: localText !== cloudText,
      };
    })
    .filter((item) => item.isDifferent);
}

export function createEmptyWorkspace(title, program, deadline) {
  const idSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 18);
  const now = new Date().toISOString();

  return {
    workspaceId: `ws-${idSlug || "app"}-${Date.now().toString().slice(-4)}`,
    title: title.trim(),
    program: program.trim() || "General Scholarship",
    deadline: deadline || "2027-03-01",
    revision: 1,
    syncStatus: "pending",
    lastSyncedAt: null,
    lastActivityAt: now,
    lastActiveSection: "profile",
    lastFocusedField: "profile.fullName",
    lastFocusedLabel: "Full Name",
    checkpointNote: "New workspace created locally",
    data: {
      profile: {
        fullName: "",
        contactEmail: "",
        phone: "",
        university: "",
        program: "",
        location: "",
      },
      academics: {
        gpa: "",
        gpaScale: "10.0",
        graduationYear: "2027",
        degreeLevel: "Undergraduate",
        honors: "",
      },
      essay: {
        prompt: ESSAY_PROMPTS[0],
        essayTitle: "",
        response: "",
      },
      checklist: {
        transcriptReady: false,
        recommendationsCount: "0",
        idVerified: false,
        financialAidStatement: false,
        portfolioAttached: false,
        finalAttestation: false,
      },
    },
    conflictCloudSnapshot: null,
    recoveryHistory: [
      {
        id: `chk-${Date.now()}`,
        timestamp: now,
        section: "profile",
        field: "Full Name",
        revision: 1,
        summary: "Workspace initialized locally",
      },
    ],
  };
}
