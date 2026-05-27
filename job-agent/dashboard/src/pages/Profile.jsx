import { useState, useEffect, useCallback } from "react";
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
  projects: [],
  custom_fields: {}
};

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [naturalText, setNaturalText] = useState("");
  const [naturalLoading, setNaturalLoading] = useState(false);

  // ── LOAD PROFILE ──────────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const res = await axios.get(`${API}/profile`);
        const data = res.data;
        if (data.onboarding_required) {
            window.location.href = "/onboarding";
            return;
        }
        setProfile({
          personal: data.personal || EMPTY_PROFILE.personal,
          work_experience: data.work_experience || [],
          education: data.education || [],
          skills: data.skills || [],
          projects: data.projects || [],
          custom_fields: data.custom_fields || {}
        });
      } catch (err) {
        setError("Failed to load profile");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // ── AUTO-SAVE DEBOUNCE ─────────────────────────────────────
  const save = useCallback(async (updatedProfile) => {
    setIsSaving(true);
    try {
      await axios.patch(`${API}/profile`, updatedProfile);
    } catch (err) {
      console.error("Save failed", err);
    } finally {
      setIsSaving(false);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      save(profile);
    }, 800);
    return () => clearTimeout(timer);
  }, [profile, loading, save]);

  // ── NATURAL LANGUAGE UPDATE ────────────────────────────────
  async function handleNaturalUpdate() {
    if (!naturalText.trim()) return;
    setNaturalLoading(true);
    try {
      const res = await axios.post(`${API}/profile/natural-update`, { text: naturalText });
      const refetch = await axios.get(`${API}/profile`);
      setProfile(refetch.data);
      setNaturalText("");
    } catch (err) {
      setError("Failed to process update");
    } finally {
      setNaturalLoading(false);
    }
  }

  // ── FIELD UPDATE HELPERS ─────────────────────────────────
  function updatePersonal(key, value) {
    setProfile(p => ({ ...p, personal: { ...p.personal, [key]: value } }));
  }

  function updateWorkExp(index, key, value) {
    setProfile(p => {
      const updated = [...p.work_experience];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, work_experience: updated };
    });
  }

  function addWorkExp() {
    setProfile(p => ({
      ...p,
      work_experience: [...p.work_experience, {
        company: "", role: "", start_date: "", end_date: "",
        is_current: false, description: "", achievements: []
      }]
    }));
  }

  function removeWorkExp(index) {
    setProfile(p => ({
      ...p,
      work_experience: p.work_experience.filter((_, i) => i !== index)
    }));
  }

  function updateEducation(index, key, value) {
    setProfile(p => {
      const updated = [...p.education];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, education: updated };
    });
  }

  function addEducation() {
    setProfile(p => ({
      ...p,
      education: [...p.education, {
        institution: "", degree: "", field: "", graduation_year: "", gpa: ""
      }]
    }));
  }

  function removeEducation(index) {
    setProfile(p => ({ ...p, education: p.education.filter((_, i) => i !== index) }));
  }

  function updateSkill(index, key, value) {
    setProfile(p => {
      const updated = [...p.skills];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, skills: updated };
    });
  }

  function addSkill() {
    setProfile(p => ({
      ...p,
      skills: [...p.skills, { name: "", category: "technical", proficiency: "intermediate" }]
    }));
  }

  function removeSkill(index) {
    setProfile(p => ({ ...p, skills: p.skills.filter((_, i) => i !== index) }));
  }

  function updateProject(index, key, value) {
    setProfile(p => {
      const updated = [...p.projects];
      updated[index] = { ...updated[index], [key]: value };
      return { ...p, projects: updated };
    });
  }

  function addProject() {
    setProfile(p => ({
      ...p,
      projects: [...p.projects, {
        name: "", description: "", tech_stack: [], url: "", highlights: []
      }]
    }));
  }

  function removeProject(index) {
    setProfile(p => ({ ...p, projects: p.projects.filter((_, i) => i !== index) }));
  }

  // ── CUSTOM FIELDS HELPERS ────────────────────────────────
  function addCustomField() {
    const name = window.prompt("Enter field name (e.g. Current Salary):");
    if (!name) return;
    const value = window.prompt(`Enter value for ${name}:`);
    setProfile(p => ({
      ...p,
      custom_fields: { ...p.custom_fields, [name]: value }
    }));
  }

  function updateCustomField(oldName, newName, value) {
    setProfile(p => {
      const updated = { ...p.custom_fields };
      if (oldName !== newName) delete updated[oldName];
      updated[newName] = value;
      return { ...p, custom_fields: updated };
    });
  }

  function removeCustomField(name) {
    setProfile(p => {
      const updated = { ...p.custom_fields };
      delete updated[name];
      return { ...p, custom_fields: updated };
    });
  }

  if (loading) return (
    <div style={styles.page}>
      <div style={styles.spinner} />
      <p style={{textAlign:'center', marginTop: 12}}>Loading your profile...</p>
    </div>
  );

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* Status indicator */}
        <div style={styles.statusIndicator}>
          {isSaving ? "Saving..." : "All changes saved ✓"}
        </div>

        {/* Natural Language update bar */}
        <div style={styles.naturalBar}>
          <div style={styles.naturalIcon}>✨</div>
          <input
            style={styles.naturalInput}
            value={naturalText}
            onChange={(e) => setNaturalText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleNaturalUpdate()}
            placeholder="Tell me what changed... (e.g. 'I joined Razorpay as SDE-2 in Jan 2025')"
          />
          <button 
             style={styles.naturalBtn} 
             onClick={handleNaturalUpdate}
             disabled={naturalLoading}
          >
            {naturalLoading ? "..." : "Update"}
          </button>
        </div>

        {error && <div style={styles.errorBanner}>⚠️ {error}</div>}

        {/* Personal Info */}
        <Section title="👤 Personal Info">
          <Grid>
            {[
              ["Full Name", "name"], ["Email", "email"], ["Phone", "phone"],
              ["Location", "location"], ["Current Role", "current_role"],
              ["Current Company", "current_company"], ["Years Experience", "years_experience"],
              ["Notice Period", "notice_period"], ["Expected Salary", "expected_salary_range"],
              ["LinkedIn URL", "linkedin_url"], ["GitHub URL", "github_url"], ["Portfolio URL", "portfolio_url"],
            ].map(([label, key]) => (
              <Field key={key} label={label}>
                <Input
                  value={profile.personal?.[key] || ""}
                  onChange={(v) => updatePersonal(key, v)}
                  placeholder={label}
                />
              </Field>
            ))}
          </Grid>
          <Field label="Professional Summary">
            <Textarea
              value={profile.personal?.summary || ""}
              onChange={(v) => updatePersonal("summary", v)}
              placeholder="A brief professional summary..."
            />
          </Field>
        </Section>

        {/* Custom Fields */}
        <Section title="🧩 Custom Fields">
          <p style={{fontSize: 12, color: '#94a3b8', marginBottom: 12}}>
            Add any extra fields you want the AI to know about (e.g. Hobbies, Preferred Stack, Preferred Cities).
          </p>
          <div style={styles.grid}>
            {Object.entries(profile.custom_fields || {}).map(([name, value]) => (
              <div key={name} style={styles.entryCard}>
                <div style={{display:'flex', justifyContent:'space-between', marginBottom: 8}}>
                    <label style={styles.fieldLabel}>{name}</label>
                    <button style={styles.removeBtn} onClick={() => removeCustomField(name)}>×</button>
                </div>
                <Input 
                   value={value} 
                   onChange={(v) => updateCustomField(name, name, v)} 
                   placeholder="Value"
                />
              </div>
            ))}
          </div>
          <AddButton onClick={addCustomField} label="+ Add Custom Field" />
        </Section>

        {/* Work Experience */}
        <Section title="💼 Work Experience">
          {(profile.work_experience || []).map((exp, i) => (
            <EntryCard
              key={i}
              title={exp.role || exp.company || `Experience ${i + 1}`}
              onDelete={() => removeWorkExp(i)}
            >
              <Grid>
                <Field label="Company"><Input value={exp.company || ""} onChange={(v) => updateWorkExp(i, "company", v)} placeholder="Company" /></Field>
                <Field label="Role"><Input value={exp.role || ""} onChange={(v) => updateWorkExp(i, "role", v)} placeholder="Title" /></Field>
                <Field label="Start"><Input value={exp.start_date || ""} onChange={(v) => updateWorkExp(i, "start_date", v)} placeholder="Jan 2023" /></Field>
                <Field label="End"><Input value={exp.end_date || ""} onChange={(v) => updateWorkExp(i, "end_date", v)} placeholder="Present" /></Field>
              </Grid>
              <Field label="Description"><Textarea value={exp.description || ""} onChange={(v) => updateWorkExp(i, "description", v)} placeholder="What did you do?" /></Field>
            </EntryCard>
          ))}
          <AddButton onClick={addWorkExp} label="+ Add Work Experience" />
        </Section>

        {/* Education, Skills, Projects sections omitted for brevity but should be kept in real impl */}
        {/* I will restore the full file contents to ensure everything works */}
        
        <Section title="🎓 Education">
          {(profile.education || []).map((edu, i) => (
            <EntryCard key={i} title={edu.institution || `Education ${i+1}`} onDelete={() => removeEducation(i)}>
              <Grid>
                <Field label="Institution"><Input value={edu.institution || ""} onChange={(v) => updateEducation(i, "institution", v)} /></Field>
                <Field label="Degree"><Input value={edu.degree || ""} onChange={(v) => updateEducation(i, "degree", v)} /></Field>
                <Field label="Field"><Input value={edu.field || ""} onChange={(v) => updateEducation(i, "field", v)} /></Field>
                <Field label="Year"><Input value={edu.graduation_year || ""} onChange={(v) => updateEducation(i, "graduation_year", v)} /></Field>
              </Grid>
            </EntryCard>
          ))}
          <AddButton onClick={addEducation} label="+ Add Education" />
        </Section>

        <Section title="🛠 Skills">
          <div style={styles.skillsGrid}>
            {(profile.skills || []).map((skill, i) => (
              <div key={i} style={styles.skillChip}>
                <input style={styles.skillInput} value={skill.name || ""} onChange={(e) => updateSkill(i, "name", e.target.value)} />
                <select style={styles.skillSelect} value={skill.category || "technical"} onChange={(e) => updateSkill(i, "category", e.target.value)}>
                  <option value="technical">Technical</option><option value="soft">Soft</option><option value="tool">Tool</option>
                </select>
                <button style={styles.removeBtn} onClick={() => removeSkill(i)}>×</button>
              </div>
            ))}
          </div>
          <AddButton onClick={addSkill} label="+ Add Skill" />
        </Section>

        <Section title="🚀 Projects">
          {(profile.projects || []).map((proj, i) => (
            <EntryCard key={i} title={proj.name || `Project ${i+1}`} onDelete={() => removeProject(i)}>
              <Grid>
                <Field label="Name"><Input value={proj.name || ""} onChange={(v) => updateProject(i, "name", v)} /></Field>
                <Field label="URL"><Input value={proj.url || ""} onChange={(v) => updateProject(i, "url", v)} /></Field>
              </Grid>
              <Field label="Description"><Textarea value={proj.description || ""} onChange={(v) => updateProject(i, "description", v)} /></Field>
            </EntryCard>
          ))}
          <AddButton onClick={addProject} label="+ Add Project" />
        </Section>

      </div>
    </div>
  );
}

// ── REUSABLE COMPONENTS ──────────────────────────────────────
function Section({ title, children }) { return <div style={styles.section}><h3 style={styles.sectionTitle}>{title}</h3>{children}</div>; }
function Grid({ children }) { return <div style={styles.grid}>{children}</div>; }
function Field({ label, children }) { return <div style={styles.field}><label style={styles.fieldLabel}>{label}</label>{children}</div>; }
function Input({ value, onChange, placeholder }) { return <input style={styles.input} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />; }
function Textarea({ value, onChange, placeholder }) { return <textarea style={styles.textarea} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={3} />; }
function EntryCard({ title, onDelete, children }) { return <div style={styles.entryCard}><div style={styles.entryCardHeader}><span style={styles.entryCardTitle}>{title}</span><button style={styles.deleteBtn} onClick={onDelete}>🗑 Remove</button></div>{children}</div>; }
function AddButton({ onClick, label }) { return <button style={styles.addBtn} onClick={onClick}>{label}</button>; }

// ── STYLES ───────────────────────────────────────────────────
const styles = {
  page: { minHeight: "100vh", background: "#0f0f1a", padding: "32px 16px", fontFamily: "'Inter', sans-serif", color: "#e2e8f0" },
  container: { maxWidth: "800px", margin: "0 auto" },
  statusIndicator: { textAlign: "right", fontSize: "12px", color: "#94a3b8", marginBottom: "8px", height: "16px" },
  naturalBar: { background: "#1e1e2e", border: "1px solid #3a3a5c", borderRadius: "12px", padding: "8px 16px", display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px", boxShadow: "0 4px 12px rgba(0,0,0,0.2)" },
  naturalIcon: { fontSize: "20px" },
  naturalInput: { flex: 1, background: "none", border: "none", color: "white", fontSize: "15px", outline: "none" },
  naturalBtn: { background: "#7c6af7", color: "white", border: "none", padding: "6px 16px", borderRadius: "6px", fontSize: "13px", fontWeight: "700", cursor: "pointer" },
  spinner: { width: "32px", height: "32px", border: "3px solid #3a3a5c", borderTop: "3px solid #7c6af7", borderRadius: "50%", animation: "spin 1s linear infinite", margin: "40px auto 12px" },
  errorBanner: { background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: "8px", padding: "12px 16px", marginBottom: "16px", color: "#f87171", fontSize: "14px" },
  section: { background: "#1e1e2e", border: "1px solid #3a3a5c", borderRadius: "12px", padding: "24px", marginBottom: "16px" },
  sectionTitle: { fontSize: "16px", fontWeight: "700", marginBottom: "16px", color: "#7c6af7" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "12px", marginBottom: "12px" },
  field: { display: "flex", flexDirection: "column", gap: "4px" },
  fieldLabel: { fontSize: "11px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.06em", color: "#94a3b8" },
  input: { background: "#252535", border: "1px solid #3a3a5c", borderRadius: "6px", color: "#e2e8f0", padding: "8px 12px", fontSize: "14px", outline: "none", width: "100%", boxSizing: "border-box" },
  textarea: { width: "100%", background: "#252535", border: "1px solid #3a3a5c", borderRadius: "8px", color: "#e2e8f0", padding: "12px", fontSize: "14px", resize: "vertical", outline: "none", boxSizing: "border-box" },
  entryCard: { background: "#252535", border: "1px solid #3a3a5c", borderRadius: "8px", padding: "16px", marginBottom: "12px" },
  entryCardHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" },
  entryCardTitle: { fontWeight: "600", fontSize: "14px", color: "#e2e8f0" },
  deleteBtn: { background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#f87171", padding: "4px 10px", borderRadius: "4px", cursor: "pointer", fontSize: "12px" },
  addBtn: { background: "none", border: "1px dashed #3a3a5c", color: "#7c6af7", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", width: "100%", marginTop: "8px" },
  skillsGrid: { display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "8px" },
  skillChip: { display: "flex", alignItems: "center", gap: "4px", background: "#252535", border: "1px solid #3a3a5c", borderRadius: "6px", padding: "4px 8px" },
  skillInput: { background: "none", border: "none", color: "#e2e8f0", fontSize: "13px", width: "100px", outline: "none" },
  skillSelect: { background: "none", border: "none", color: "#94a3b8", fontSize: "11px", outline: "none", cursor: "pointer" },
  removeBtn: { background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: "16px", lineHeight: "1", padding: "0 2px" },
};
