import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BriefcaseBusiness, Code2, FileText, Globe, Save, Check } from "lucide-react";

const EMPTY_FORM = {
  title: "", company_name: "", career_path_id: "", description: "",
  eligibility_notes: "", source_url: "", checked_at: "",
  listing_type: "Demo", listing_status: "Draft", skillIds: [],
};

export default function InternshipForm({
  internship, careerPaths = [], skills = [], saving = false,
  onSave, onCancel,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [skillSearch, setSkillSearch] = useState("");
  const [error, setError] = useState("");
  const editing = Boolean(internship?.id);

  useEffect(() => {
    setError("");
    setSkillSearch("");
    setForm(internship ? {
      title: internship.title || "",
      company_name: internship.company_name || "",
      career_path_id: internship.career_path_id || "",
      description: internship.description || "",
      eligibility_notes: internship.eligibility_notes || "",
      source_url: internship.source_url || "",
      checked_at: internship.checked_at ? internship.checked_at.slice(0, 10) : "",
      listing_type: internship.listing_type || "Demo",
      listing_status: internship.listing_status || "Draft",
      skillIds: internship.requiredSkillIds || [],
    } : { ...EMPTY_FORM });
  }, [internship]);

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return skills.filter(s => !q || `${s.name} ${s.category || ""}`.toLowerCase().includes(q));
  }, [skills, skillSearch]);

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const toggleSkill = id => setForm(current => ({
    ...current,
    skillIds: current.skillIds.includes(id)
      ? current.skillIds.filter(x => x !== id)
      : [...current.skillIds, id],
  }));

  async function submitWithStatus(nextStatus) {
    setError("");
    const values = { ...form, listing_status: nextStatus };
    if (!values.title.trim()) return setError("Enter an internship title.");
    if (!values.career_path_id) return setError("Select a career category.");
    if (values.listing_status === "Published" && !values.skillIds.length)
      return setError("Select at least one required technical skill before publishing.");
    if (values.listing_type === "Real" && values.listing_status === "Published") {
      if (!values.source_url.trim()) return setError("A source URL is required for a published Real opportunity.");
      try {
        const url = new URL(values.source_url);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      } catch { return setError("Enter a valid HTTP or HTTPS source URL."); }
      if (!values.checked_at) return setError("Select the date the source was checked.");
    }
    try { await onSave(values); }
    catch (err) { setError(err.message || "Unable to save this internship."); }
  }

  async function submit(e) {
    e.preventDefault();
    await submitWithStatus(form.listing_status);
  }

  return (
    <section className="scp-workspace-page">
      <div className="scp-page-banner">
        <div className="scp-banner-icon"><BriefcaseBusiness size={30}/></div>
        <div>
          <span className="scp-eyebrow">ADMINISTRATOR PORTAL / INTERNSHIPS</span>
          <h1>{editing ? "Edit Internship" : "Add New Internship"}</h1>
          <p>{editing ? "Update opportunity details and required technical skills." : "Create a new internship opportunity in SmartCareerPath."}</p>
        </div>
      </div>
      <button type="button" className="scp-back-link" onClick={onCancel}><ArrowLeft size={18}/> Back to Internships</button>

      <form onSubmit={submit} className="scp-editor-grid">
        <div className="scp-editor-column">
          <section className="scp-editor-card">
            <h2><BriefcaseBusiness size={20}/> Basic Information</h2>
            <label className="scp-field"><span>Internship Title <b>*</b></span>
              <input value={form.title} onChange={e => update("title", e.target.value)} placeholder="e.g. Software Engineering Intern" maxLength={160} required/>
            </label>
            <label className="scp-field"><span>Company / Organization</span>
              <input value={form.company_name} onChange={e => update("company_name", e.target.value)} placeholder="Enter company or organization name" maxLength={160}/>
            </label>
            <label className="scp-field"><span>Career Category <b>*</b></span>
              <select value={form.career_path_id} onChange={e => update("career_path_id", e.target.value)} required>
                <option value="">Select career category</option>
                {careerPaths.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="scp-field"><span>Internship Description <b>*</b></span>
              <textarea rows={5} value={form.description} onChange={e => update("description", e.target.value)} placeholder="Enter internship information, responsibilities and requirements..." maxLength={5000}/>
            </label>
            <label className="scp-field"><span>Eligibility Notes</span>
              <textarea rows={3} value={form.eligibility_notes} onChange={e => update("eligibility_notes", e.target.value)} placeholder="Add eligibility information if available..." maxLength={2000}/>
            </label>
          </section>

          <section className="scp-editor-card">
            <h2><Globe size={20}/> Publication Status</h2>
            <div className="scp-current-status">
              <span>Current Status</span><strong className={`scp-badge status-${form.listing_status.toLowerCase()}`}>{form.listing_status}</strong>
            </div>
            <p className="scp-help-text">
              {form.listing_status === "Published"
                ? "This opportunity will be visible to students when saved."
                : form.listing_status === "Archived"
                  ? "This opportunity will be hidden from student listings and retained."
                  : "Not visible to students. You can publish this opportunity after completing the required information and selecting at least one technical skill."}
            </p>
            <label className="scp-field"><span>Publication Status <b>*</b></span>
              <select value={form.listing_status} onChange={e => update("listing_status", e.target.value)}>
                <option value="Draft">Draft</option><option value="Published">Published</option><option value="Archived">Archived</option>
              </select>
            </label>
          </section>
        </div>

        <div className="scp-editor-column">
          <section className="scp-editor-card">
            <h2><Code2 size={20}/> Required Technical Skills</h2>
            <p className="scp-help-text">Select from the shared technical skill catalogue.</p>
            <input className="scp-skill-filter" value={skillSearch} onChange={e => setSkillSearch(e.target.value)} placeholder="Search technical skills..."/>
            <div className="scp-skill-grid">
              {filteredSkills.map(skill => {
                const selected = form.skillIds.includes(skill.id);
                return <button type="button" key={skill.id} className={`scp-skill-option ${selected ? "selected" : ""}`} onClick={() => toggleSkill(skill.id)}>
                  <span className="scp-check-box">{selected && <Check size={13}/>}</span>
                  <span>{skill.name}{skill.category && <small>{skill.category}</small>}</span>
                </button>;
              })}
              {!filteredSkills.length && <p className="scp-help-text">No matching active skills found.</p>}
            </div>
            <div className="scp-selected-line">{form.skillIds.length} technical skill(s) selected</div>
            {form.listing_status === "Published" && !form.skillIds.length && <p className="scp-validation-note">At least one required skill is needed to publish.</p>}
          </section>

          <section className="scp-editor-card">
            <h2><FileText size={20}/> Listing Information</h2>
            <fieldset className="scp-type-fieldset">
              <legend>Opportunity Type <b>*</b></legend>
              {[
                ["Demo", "Demo – Academic testing"],
                ["Real", "Real – Genuine opportunity"],
                ["Historical", "Historical – Reference record"],
              ].map(([value, label]) => <label key={value}>
                <input type="radio" name="listing_type" checked={form.listing_type === value} onChange={() => update("listing_type", value)}/>
                <span>{label}</span>
              </label>)}
            </fieldset>
            <label className="scp-field"><span>Source URL / Reference {form.listing_type === "Real" && form.listing_status === "Published" && <b>*</b>}</span>
              <input type="url" value={form.source_url} onChange={e => update("source_url", e.target.value)} placeholder="https://example.com/internship"/>
            </label>
            <label className="scp-field"><span>Source Checked Date {form.listing_type === "Real" && form.listing_status === "Published" && <b>*</b>}</span>
              <input type="date" value={form.checked_at} onChange={e => update("checked_at", e.target.value)}/>
            </label>
          </section>
        </div>

        {error && <div className="scp-alert scp-alert-error scp-form-error" role="alert">{error}</div>}
        <footer className="scp-editor-actions">
          <button type="button" className="scp-button scp-button-light" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="button" className="scp-button scp-button-outline" disabled={saving} onClick={() => submitWithStatus("Draft")}><Save size={17}/>{saving ? "Saving..." : "Save as Draft"}</button>
          <button type="button" className="scp-button scp-button-primary" disabled={saving} onClick={() => submitWithStatus("Published")}><Check size={17}/>{saving ? "Saving..." : editing ? "Save Changes & Publish" : "Publish"}</button>
        </footer>
      </form>
    </section>
  );
}
