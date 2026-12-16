import { ArrowLeft, BriefcaseBusiness, CalendarDays, ExternalLink, Pencil, Tag, Code2, Archive } from "lucide-react";

export default function InternshipDetailsPage({ record, onBack, onEdit, onArchive }) {
  if (!record) return null;
  const skills = record.requiredSkills || [];
  return (
    <section className="scp-workspace-page">
      <div className="scp-page-banner">
        <div className="scp-banner-icon"><BriefcaseBusiness size={30}/></div>
        <div><span className="scp-eyebrow">ADMINISTRATOR PORTAL / INTERNSHIPS</span><h1>Internship Management</h1><p>Review opportunity information and publication details.</p></div>
      </div>
      <button type="button" className="scp-back-link" onClick={onBack}><ArrowLeft size={18}/> Back to Internships</button>
      <article className="scp-details-card">
        <header className="scp-details-heading">
          <div className="scp-details-company-icon"><BriefcaseBusiness size={27}/></div>
          <div className="scp-details-name"><h2>{record.title}</h2><p>{record.company_name || "Organization not provided"}</p></div>
          <span className={`scp-badge status-${String(record.listing_status || "Draft").toLowerCase()}`}>{record.listing_status || "Draft"}</span>
          <span className={`scp-badge type-${String(record.listing_type || "Demo").toLowerCase()}`}>{record.listing_type || "Demo"}</span>
        </header>
        <div className="scp-details-columns">
          <div className="scp-details-info">
            <div className="scp-detail-row"><Tag/><b>Career Category</b><span>{record.career?.name || "Not available"}</span></div>
            <div className="scp-detail-row"><CalendarDays/><b>Source Checked</b><span>{record.checked_at || "Not provided"}</span></div>
            <div className="scp-detail-row"><ExternalLink/><b>Source Information</b><span>{record.source_url ? <a href={record.source_url} target="_blank" rel="noreferrer">Open source <ExternalLink size={13}/></a> : "Not provided"}</span></div>
            <div className="scp-detail-row"><Code2/><b>Required Technical Skills</b><span className="scp-detail-skills">{skills.length ? skills.map(s => <i key={s.id}>{s.name}</i>) : "No skills associated"}</span></div>
            <section className="scp-details-text"><h3>Internship Description</h3><p>{record.description || "No description provided."}</p></section>
            <section className="scp-details-text"><h3>Eligibility Notes</h3><p>{record.eligibility_notes || "Not provided."}</p></section>
          </div>
          <aside className="scp-archive-panel">
            <div className="scp-archive-symbol"><Archive size={27}/></div>
            <h3>{record.listing_status === "Archived" ? "Archived Opportunity" : "Manage Opportunity"}</h3>
            <p>{record.listing_status === "Archived"
              ? "This opportunity is archived and hidden from student listings. Its information and skill associations are retained."
              : "You can update this opportunity or archive it. Archived records remain stored and are hidden from student listings."}</p>
            <div className="scp-details-actions">
              <button type="button" className="scp-button scp-button-light" onClick={onBack}>Back</button>
              <button type="button" className="scp-button scp-button-outline" onClick={onEdit}><Pencil size={16}/> Edit</button>
              {record.listing_status !== "Archived" && <button type="button" className="scp-button scp-button-danger" onClick={onArchive}><Archive size={16}/> Archive</button>}
            </div>
          </aside>
        </div>
      </article>
    </section>
  );
}
