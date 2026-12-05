export const WORKSPACE_SECTIONS = [
  {
    id: "profile",
    label: "Applicant Profile",
    shortLabel: "Profile",
    description: "Personal contact details and academic institution",
  },
  {
    id: "academics",
    label: "Academic Details",
    shortLabel: "Academics",
    description: "GPA, degree program, and academic distinctions",
  },
  {
    id: "essay",
    label: "Statement of Purpose",
    shortLabel: "Essay",
    description: "Personal narrative and scholarship goals",
  },
  {
    id: "checklist",
    label: "Supporting Checklist",
    shortLabel: "Checklist",
    description: "Required documents and submission readiness",
  },
];

export const ESSAY_PROMPTS = [
  "Describe a technical or community challenge you solved and how this scholarship will advance your academic goals.",
  "Explain how your coursework and independent projects prepare you for leadership in your field.",
  "Reflect on an experience that shaped your educational trajectory and long-term impact.",
];

export function createDefaultScholarshipData() {
  return {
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
  };
}

export function normalizeScholarshipData(rawData) {
  const defaults = createDefaultScholarshipData();
  const safe = rawData && typeof rawData === "object" ? rawData : {};

  return {
    profile: { ...defaults.profile, ...(safe.profile || {}) },
    academics: { ...defaults.academics, ...(safe.academics || {}) },
    essay: { ...defaults.essay, ...(safe.essay || {}) },
    checklist: { ...defaults.checklist, ...(safe.checklist || {}) },
  };
}
