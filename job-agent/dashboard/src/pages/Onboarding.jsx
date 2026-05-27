import { useState } from "react";
import axios from "axios";

const API = "http://localhost:8000";

const EMPTY_PROFILE = {
  personal: {
    name: "", email: "", phone: "", location: "",
    linkedin_url: "", github_url: "", portfolio_url: "",
    summary: "", current_role: "", current_company: "",
    years_experience: "", notice_period: "", expected_salary_range: ""
  },
  work_experience: [],
  education: [],
  skills: [],
  projects: []
};

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [extracted, setExtracted] = useState(EMPTY_PROFILE);
  const [dragOver, setDragOver] = useState(false);

  // ── STEP 1: FILE UPLOAD ──────────────────────────────────
  async function handleFile(file) {
    if (!file) return;
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", "file");

    try {
      const res = await axios.post(`${API}/onboarding/extract`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setExtracted({ ...EMPTY_PROFILE, ...res.data });
      setStep(2);
    } catch (err) {
      setError("Failed to extract — check backend is running on port 8000");
    } finally {
      setLoading(false);
    }
  }

  // ── STEP 2: SAVE PROFILE ─────────────────────────────────
  async function saveProfile() {
    setLoading(true);
    try {
      await axios.post(`${API}/onboarding/finish`, extracted); // Changed to /onboarding/finish based on backend
      window.location.href = "/profile";
    } catch (err) {
      setError("Failed to save profile");
    } finally {
      setLoading(false);
    }
  }

  // ── FIELD UPDATE HELPERS ─────────────────────────────────
  function updatePersonal(key, value) {
    setExtracted(p => ({ ...p, personal: { ...p.personal, [key]: value } }));
  }

  function updateWorkExp(index, key, value) {
    setExtracted(p => {
      const updated = [...p.work_experience];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, work_experience: updated };
    });
  }

  function addWorkExp() {
    setExtracted(p => ({
      ...p,
      work_experience: [...p.work_experience, {
        company: "", role: "", start_date: "", end_date: "",
        is_current: false, description: "", achievements: []
      }]
    }));
  }

  function removeWorkExp(index) {
    setExtracted(p => ({
      ...p,
      work_experience: p.work_experience.filter((_, i) => i !== index)
    }));
  }

  function updateEducation(index, key, value) {
    setExtracted(p => {
      const updated = [...p.education];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, education: updated };
    });
  }

  function addEducation() {
    setExtracted(p => ({
      ...p,
      education: [...p.education, {
        institution: "", degree: "", field: "", graduation_year: "", gpa: ""
      }]
    }));
  }

  function removeEducation(index) {
    setExtracted(p => ({
      ...p,
      education: p.education.filter((_, i) => i !== index)
    }));
  }

  function updateSkill(index, key, value) {
    setExtracted(p => {
      const updated = [...p.skills];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, skills: updated };
    });
  }

  function addSkill() {
    setExtracted(p => ({
      ...p,
      skills: [...p.skills, { name: "", category: "technical", proficiency: "intermediate" }]
    }));
  }

  function removeSkill(index) {
    setExtracted(p => ({ ...p, skills: p.skills.filter((_, i) => i !== index) }));
  }

  function updateProject(index, key, value) {
    setExtracted(p => {
      const updated = [...p.projects];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, projects: updated };
    });
  }

  function addProject() {
    setExtracted(p => ({
      ...p,
      projects: [...p.projects, {
        name: "", description: "", tech_stack: [], url: "", highlights: []
      }]
    }));
  }

  function removeProject(index) {
    setExtracted(p => ({ ...p, projects: p.projects.filter((_, i) => i !== index) }));
  }

  // ── RENDER ───────────────────────────────────────────────
  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* Header */}
        <div style={styles.header}>
          <h1 style={styles.title}>⚡ Job Agent Setup</h1>
          <div style={styles.steps}>
            {["Import", "Review & Edit", "Done"].map((s, i) => (
              <div key={i} style={{
                ...styles.stepBadge,
                background: step === i + 1 ? "#7c6af7" : step > i + 1 ? "#4ade80" : "#2a2a3e",
                color: step >= i + 1 ? "white" : "#94a3b8"
              }}>
                {step > i + 1 ? "✓" : i + 1} {s}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div style={styles.errorBanner}>⚠️ {error}</div>
        )}

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Upload Your Resume</h2>
            <p style={styles.cardSubtitle}>
              AI will extract all your info automatically. You can edit everything after.
            </p>

            <div
              style={{
                ...styles.dropzone,
                borderColor: dragOver ? "#7c6af7" : "#3a3a5c",
                background: dragOver ? "rgba(124,106,247,0.08)" : "#252535"
              }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFile(e.dataTransfer.files[0]);
              }}
              onClick={() => document.getElementById("fileInput").click()}
            >
              {loading ? (
                <div>
                  <div style={styles.spinner} />
                  <p style={styles.dropzoneText}>Extracting your info with AI...</p>
                </div>
              ) : (
                <>
                  <div style={styles.uploadIcon}>📄</div>
                  <p style={styles.dropzoneText}>
                    Drop your PDF or DOCX here
                  </p>
                  <p style={styles.dropzoneText}>
                    or click to browse
                  </p>
                </>
              )}
            </div>

            <input
              id="fileInput"
              type="file"
              accept=".pdf,.docx"
              style={{ display: "none" }}
              onChange={(e) => handleFile(e.target.files[0])}
            />

            <div style={styles.divider}>
              <span style={styles.dividerText}>or paste text instead</span>
            </div>

            <textarea
              style={styles.textarea}
              placeholder="Paste your resume text, LinkedIn bio, or any professional info here..."
              rows={6}
              onChange={(e) => {
                if (e.target.value.length > 50) {
                  // Auto-submit after pause in typing
                  clearTimeout(window._pasteTimer);
                  window._pasteTimer = setTimeout(() => {
                    handlePastedText(e.target.value);
                  }, 1500);
                }
              }}
            />
          </div>
        )}

        {/* ── STEP 2 ── */}
        {step === 2 && (
          <div>
            <div style={styles.reviewHeader}>
              <h2 style={styles.cardTitle}>Review & Edit Your Profile</h2>
              <p style={styles.cardSubtitle}>
                AI extracted this from your resume. Edit anything that's wrong or missing.
              </p>
            </div>

            {/* Personal Info */}
            <Section title="👤 Personal Info">
              <Grid>
                {[
                  ["Full Name", "name"],
                  ["Email", "email"],
                  ["Phone", "phone"],
                  ["Location", "location"],
                  ["Current Role", "current_role"],
                  ["Current Company", "current_company"],
                  ["Years Experience", "years_experience"],
                  ["Notice Period", "notice_period"],
                  ["Expected Salary", "expected_salary_range"],
                  ["LinkedIn URL", "linkedin_url"],
                  ["GitHub URL", "github_url"],
                  ["Portfolio URL", "portfolio_url"],
                ].map(([label, key]) => (
                  <Field key={key} label={label}>
                    <Input
                      value={extracted.personal?.[key] || ""}
                      onChange={(v) => updatePersonal(key, v)}
                      placeholder={label}
                    />
                  </Field>
                ))}
              </Grid>
              <Field label="Professional Summary">
                <Textarea
                  value={extracted.personal?.summary || ""}
                  onChange={(v) => updatePersonal("summary", v)}
                  placeholder="A brief professional summary..."
                />
              </Field>
            </Section>

            {/* Work Experience */}
            <Section title="💼 Work Experience">
              {(extracted.work_experience || []).map((exp, i) => (
                <EntryCard
                  key={i}
                  title={exp.role || exp.company || `Experience ${i + 1}`}
                  onDelete={() => removeWorkExp(i)}
                >
                  <Grid>
                    <Field label="Company">
                      <Input value={exp.company || ""} onChange={(v) => updateWorkExp(i, "company", v)} placeholder="Company name" />
                    </Field>
                    <Field label="Role / Title">
                      <Input value={exp.role || ""} onChange={(v) => updateWorkExp(i, "role", v)} placeholder="Your job title" />
                    </Field>
                    <Field label="Start Date">
                      <Input value={exp.start_date || ""} onChange={(v) => updateWorkExp(i, "start_date", v)} placeholder="Jan 2023" />
                    </Field>
                    <Field label="End Date">
                      <Input value={exp.end_date || ""} onChange={(v) => updateWorkExp(i, "end_date", v)} placeholder="Present" />
                    </Field>
                  </Grid>
                  <Field label="Description">
                    <Textarea value={exp.description || ""} onChange={(v) => updateWorkExp(i, "description", v)} placeholder="What did you do in this role?" />
                  </Field>
                </EntryCard>
              ))}
              <AddButton onClick={addWorkExp} label="+ Add Work Experience" />
            </Section>

            {/* Education */}
            <Section title="🎓 Education">
              {(extracted.education || []).map((edu, i) => (
                <EntryCard
                  key={i}
                  title={edu.institution || `Education ${i + 1}`}
                  onDelete={() => removeEducation(i)}
                >
                  <Grid>
                    <Field label="Institution">
                      <Input value={edu.institution || ""} onChange={(v) => updateEducation(i, "institution", v)} placeholder="University / College" />
                    </Field>
                    <Field label="Degree">
                      <Input value={edu.degree || ""} onChange={(v) => updateEducation(i, "degree", v)} placeholder="B.Tech / MBA etc." />
                    </Field>
                    <Field label="Field of Study">
                      <Input value={edu.field || ""} onChange={(v) => updateEducation(i, "field", v)} placeholder="Computer Science" />
                    </Field>
                    <Field label="Graduation Year">
                      <Input value={edu.graduation_year || ""} onChange={(v) => updateEducation(i, "graduation_year", v)} placeholder="2024" />
                    </Field>
                  </Grid>
                </EntryCard>
              ))}
              <AddButton onClick={addEducation} label="+ Add Education" />
            </Section>

            {/* Skills */}
            <Section title="🛠 Skills">
              <div style={styles.skillsGrid}>
                {(extracted.skills || []).map((skill, i) => (
                  <div key={i} style={styles.skillChip}>
                    <input
                      style={styles.skillInput}
                      value={skill.name || ""}
                      onChange={(e) => updateSkill(i, "name", e.target.value)}
                      placeholder="Skill name"
                    />
                    <select
                      style={styles.skillSelect}
                      value={skill.category || "technical"}
                      onChange={(e) => updateSkill(i, "category", e.target.value)}
                    >
                      <option value="technical">Technical</option>
                      <option value="soft">Soft</option>
                      <option value="language">Language</option>
                      <option value="tool">Tool</option>
                    </select>
                    <button style={styles.removeBtn} onClick={() => removeSkill(i)}>×</button>
                  </div>
                ))}
              </div>
              <AddButton onClick={addSkill} label="+ Add Skill" />
            </Section>

            {/* Projects */}
            <Section title="🚀 Projects">
              {(extracted.projects || []).map((proj, i) => (
                <EntryCard
                  key={i}
                  title={proj.name || `Project ${i + 1}`}
                  onDelete={() => removeProject(i)}
                >
                  <Grid>
                    <Field label="Project Name">
                      <Input value={proj.name || ""} onChange={(v) => updateProject(i, "name", v)} placeholder="Project name" />
                    </Field>
                    <Field label="URL">
                      <Input value={proj.url || ""} onChange={(v) => updateProject(i, "url", v)} placeholder="github.com/..." />
                    </Field>
                  </Grid>
                  <Field label="Description">
                    <Textarea value={proj.description || ""} onChange={(v) => updateProject(i, "description", v)} placeholder="What does this project do?" />
                  </Field>
                  <Field label="Tech Stack (comma separated)">
                    <Input
                      value={Array.isArray(proj.tech_stack) ? proj.tech_stack.join(", ") : proj.tech_stack || ""}
                      onChange={(v) => updateProject(i, "tech_stack", v.split(",").map(s => s.trim()))}
                      placeholder="React, Python, FastAPI..."
                    />
                  </Field>
                </EntryCard>
              ))}
              <AddButton onClick={addProject} label="+ Add Project" />
            </Section>

            {/* Save Button */}
            <div style={styles.saveRow}>
              <button style={styles.backBtn} onClick={() => setStep(1)}>← Back</button>
              <button
                style={{ ...styles.saveBtn, opacity: loading ? 0.7 : 1 }}
                onClick={saveProfile}
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Profile & Continue →"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  async function handlePastedText(text) {
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/onboarding/extract`,
        { type: "text", content: text },
        { headers: { "Content-Type": "application/json" } }
      );
      setExtracted({ ...EMPTY_PROFILE, ...res.data });
      setStep(2);
    } catch (err) {
      setError("Failed to extract from text");
    } finally {
      setLoading(false);
    }
  }
}

// ── REUSABLE COMPONENTS ──────────────────────────────────────

function Section({ title, children }) {
  return (
    <div style={styles.section}>
      <h3 style={styles.sectionTitle}>{title}</h3>
      {children}
    </div>
  );
}

function Grid({ children }) {
  return <div style={styles.grid}>{children}</div>;
}

function Field({ label, children }) {
  return (
    <div style={styles.field}>
      <label style={styles.fieldLabel}>{label}</label>
      {children}
    </div>
  );
}

function Input({ value, onChange, placeholder }) {
  return (
    <input
      style={styles.input}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

function Textarea({ value, onChange, placeholder }) {
  return (
    <textarea
      style={styles.textarea}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={3}
    />
  );
}

function EntryCard({ title, onDelete, children }) {
  return (
    <div style={styles.entryCard}>
      <div style={styles.entryCardHeader}>
        <span style={styles.entryCardTitle}>{title}</span>
        <button style={styles.deleteBtn} onClick={onDelete}>🗑 Remove</button>
      </div>
      {children}
    </div>
  );
}

function AddButton({ onClick, label }) {
  return (
    <button style={styles.addBtn} onClick={onClick}>{label}</button>
  );
}

// ── STYLES ───────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: "100vh",
    background: "#0f0f1a",
    padding: "32px 16px",
    fontFamily: "'Inter', system-ui, sans-serif",
    color: "#e2e8f0",
  },
  container: {
    maxWidth: "800px",
    margin: "0 auto",
  },
  header: {
    marginBottom: "32px",
    textAlign: "center",
  },
  title: {
    fontSize: "28px",
    fontWeight: "800",
    color: "#7c6af7",
    marginBottom: "16px",
  },
  steps: {
    display: "flex",
    justifyContent: "center",
    gap: "8px",
  },
  stepBadge: {
    padding: "6px 16px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },
  card: {
    background: "#1e1e2e",
    border: "1px solid #3a3a5c",
    borderRadius: "12px",
    padding: "32px",
  },
  cardTitle: {
    fontSize: "20px",
    fontWeight: "700",
    marginBottom: "8px",
  },
  cardSubtitle: {
    color: "#94a3b8",
    marginBottom: "24px",
    fontSize: "14px",
  },
  dropzone: {
    border: "2px dashed",
    borderRadius: "12px",
    padding: "48px",
    textAlign: "center",
    cursor: "pointer",
    transition: "all 0.2s",
    marginBottom: "24px",
  },
  uploadIcon: { fontSize: "48px", marginBottom: "12px" },
  dropzoneText: { fontSize: "16px", fontWeight: "600", marginBottom: "4px" },
  spinner: {
    width: "32px", height: "32px",
    border: "3px solid #3a3a5c",
    borderTop: "3px solid #7c6af7",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
    margin: "0 auto 12px",
  },
  divider: {
    textAlign: "center",
    margin: "16px 0",
    position: "relative",
  },
  dividerText: {
    background: "#1e1e2e",
    padding: "0 12px",
    color: "#94a3b8",
    fontSize: "13px",
  },
  textarea: {
    width: "100%",
    background: "#252535",
    border: "1px solid #3a3a5c",
    borderRadius: "8px",
    color: "#e2e8f0",
    padding: "12px",
    fontSize: "14px",
    fontFamily: "inherit",
    resize: "vertical",
    outline: "none",
    boxSizing: "border-box",
  },
  errorBanner: {
    background: "rgba(248,113,113,0.1)",
    border: "1px solid rgba(248,113,113,0.3)",
    borderRadius: "8px",
    padding: "12px 16px",
    marginBottom: "16px",
    color: "#f87171",
    fontSize: "14px",
  },
  reviewHeader: { marginBottom: "24px" },
  section: {
    background: "#1e1e2e",
    border: "1px solid #3a3a5c",
    borderRadius: "12px",
    padding: "24px",
    marginBottom: "16px",
  },
  sectionTitle: {
    fontSize: "16px",
    fontWeight: "700",
    marginBottom: "16px",
    color: "#7c6af7",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
    gap: "12px",
    marginBottom: "12px",
  },
  field: { display: "flex", flexDirection: "column", gap: "4px" },
  fieldLabel: {
    fontSize: "11px",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "#94a3b8",
  },
  input: {
    background: "#252535",
    border: "1px solid #3a3a5c",
    borderRadius: "6px",
    color: "#e2e8f0",
    padding: "8px 12px",
    fontSize: "14px",
    fontFamily: "inherit",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
  },
  entryCard: {
    background: "#252535",
    border: "1px solid #3a3a5c",
    borderRadius: "8px",
    padding: "16px",
    marginBottom: "12px",
  },
  entryCardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
  },
  entryCardTitle: {
    fontWeight: "600",
    fontSize: "14px",
    color: "#e2e8f0",
  },
  deleteBtn: {
    background: "rgba(248,113,113,0.1)",
    border: "1px solid rgba(248,113,113,0.3)",
    color: "#f87171",
    padding: "4px 10px",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "12px",
  },
  addBtn: {
    background: "none",
    border: "1px dashed #3a3a5c",
    color: "#7c6af7",
    padding: "8px 16px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "13px",
    fontFamily: "inherit",
    width: "100%",
    marginTop: "8px",
  },
  skillsGrid: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginBottom: "8px",
  },
  skillChip: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
    background: "#252535",
    border: "1px solid #3a3a5c",
    borderRadius: "6px",
    padding: "4px 8px",
  },
  skillInput: {
    background: "none",
    border: "none",
    color: "#e2e8f0",
    fontSize: "13px",
    width: "100px",
    outline: "none",
    fontFamily: "inherit",
  },
  skillSelect: {
    background: "none",
    border: "none",
    color: "#94a3b8",
    fontSize: "11px",
    outline: "none",
    fontFamily: "inherit",
    cursor: "pointer",
  },
  removeBtn: {
    background: "none",
    border: "none",
    color: "#f87171",
    cursor: "pointer",
    fontSize: "16px",
    lineHeight: "1",
    padding: "0 2px",
  },
  saveRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "24px",
    paddingTop: "24px",
    borderTop: "1px solid #3a3a5c",
  },
  backBtn: {
    background: "none",
    border: "1px solid #3a3a5c",
    color: "#94a3b8",
    padding: "10px 20px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontFamily: "inherit",
  },
  saveBtn: {
    background: "#7c6af7",
    border: "none",
    color: "white",
    padding: "12px 28px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: "700",
    fontFamily: "inherit",
  },
};
