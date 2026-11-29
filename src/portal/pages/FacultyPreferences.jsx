import { useState } from "react";
import { Link } from "react-router";
import PageHeading from "../components/common/PageHeading";
import PreferenceSelect from "../components/academic/PreferenceSelect";
import { buckets, componentNames, faculty, getSubSectionFaculty, sectionBase, sectionFor } from "../services/academicData";
import { RotateCcw, AlertTriangle, CheckCircle2, X, Download, FileText, Users } from "lucide-react";
import OverlayPortal from "../components/common/OverlayPortal";

export default function Preferences({ studentId, selections, prefs, setPrefs, cluster }) {
  const entries = buckets.map((bucket) => ({
    bucket,
    subject: bucket.subjects.find((subject) => subject.code === selections[bucket.id]),
  }));
  const [activeBucket, setActiveBucket] = useState(entries[0].bucket.id);
  const [showResetAllModal, setShowResetAllModal] = useState(false);
  const [showResetCurrentModal, setShowResetCurrentModal] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [resetStatus, setResetStatus] = useState("");

  const activeEntry = entries.find((entry) => entry.bucket.id === activeBucket) || entries[0];
  const subject = activeEntry.subject;

  const setPreference = (component, rank, value) => {
    if (!subject) return;
    const key = `${subject.code}-${component}`;
    setPrefs((all) => {
      const next = { ...all };
      const current = [...(all[key] || ["", "", ""])];
      current[rank] = value;
      next[key] = current;
      if (component === "L") {
        const otherComponents = subject.components.filter((c) => c !== "L");
        otherComponents.forEach((c) => {
          [0, 1, 2].forEach((subRank) => {
            const subKey = `${subject.code}-${c}-L${rank + 1}-R${subRank + 1}`;
            delete next[subKey];
          });
        });
      }
      return next;
    });
  };

  const setSubPreference = (component, lectureRank, subRank, value) => {
    if (!subject) return;
    const key = `${subject.code}-${component}-L${lectureRank + 1}-R${subRank + 1}`;
    setPrefs((all) => ({
      ...all,
      [key]: value,
    }));
  };

  const handleResetCurrentSubjectPreferences = () => {
    if (!subject) return;
    setPrefs((all) => {
      const next = { ...all };
      // Delete lecture preferences for this subject
      delete next[`${subject.code}-L`];
      // Delete all sub-component rankings for this subject
      const prefix = `${subject.code}-`;
      Object.keys(next).forEach((k) => {
        if (k.startsWith(prefix)) {
          delete next[k];
        }
      });
      return next;
    });
    setShowResetCurrentModal(false);
    setResetStatus(`Faculty preferences for ${subject.name} (${subject.code}) cleared.`);
    setTimeout(() => setResetStatus(""), 4000);
  };

  const handleResetAllFacultyPreferences = () => {
    setPrefs({});
    setShowResetAllModal(false);
    setResetStatus("All faculty preferences across all subjects cleared.");
    setTimeout(() => setResetStatus(""), 4000);
  };

  // PDF Export Handlers
  const handleDownloadMyFacultyDirectory = async () => {
    setIsDownloading(true);
    try {
      const { jsPDF } = await import("jspdf");
      const autoTableModule = await import("jspdf-autotable");
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const currentCluster = cluster || "Cluster 2";

      // Header Banner
      doc.setFillColor(36, 52, 77); // KLEF Navy
      doc.rect(0, 0, 210, 24, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(255, 255, 255);
      doc.text("Koneru Lakshmaiah Education Foundation", 14, 11);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(190, 205, 225);
      doc.text(`Student Faculty Directory · Exclusively for ${studentId || "Student"} (${currentCluster})`, 14, 18);

      // Meta Info
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

      const allCourses = buckets.flatMap((b) => b.subjects);
      const rows = faculty.flatMap((person) =>
        person.subjects.flatMap((subName) => {
          const matchedSub = allCourses.find((c) => c.name === subName);
          return person.components.map((comp) => [
            person.id,
            person.name,
            sectionFor(matchedSub?.code || subName, person.id, comp, currentCluster),
            `${comp} (${componentNames[comp] || comp})`,
            matchedSub?.code || "TBA",
            subName,
          ]);
        })
      );

      doc.text(`Generated on: ${today}  |  Student ID: ${studentId || "Student"}  |  Cohort: ${currentCluster}  |  Allocations: ${rows.length}`, 14, 31);

      autoTable(doc, {
        startY: 35,
        head: [["EMP ID", "Faculty Member", "Section", "Component", "Course Code", "Course Name"]],
        body: rows,
        theme: "striped",
        headStyles: { fillColor: [36, 52, 77], textColor: [255, 255, 255], fontSize: 8, fontStyle: "bold", halign: "left" },
        bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59], rowPageBreak: "avoid" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 46, fontStyle: "bold" }, 2: { cellWidth: 20 }, 3: { cellWidth: 32 }, 4: { cellWidth: 24 }, 5: { cellWidth: 46 } },
        margin: { left: 14, right: 14, bottom: 16 },
        didDrawPage: (data) => {
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(7.5);
          doc.setTextColor(148, 163, 184);
          doc.text(`Page ${data.pageNumber} of ${pageCount}  ·  Exclusively for ${studentId || "Student"} (${currentCluster})  ·  KLEF`, 14, doc.internal.pageSize.height - 8);
        },
      });

      const clusterSlug = currentCluster.toLowerCase().includes("1") ? "Cluster-1" : "Cluster-2";
      doc.save(`KLEF-Faculty-Directory-${clusterSlug}(3_2).pdf`);
      setShowDownloadModal(false);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadEntireFacultyDirectory = async () => {
    setIsDownloading(true);
    try {
      const { jsPDF } = await import("jspdf");
      const autoTableModule = await import("jspdf-autotable");
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

      // Header Banner
      doc.setFillColor(36, 52, 77); // KLEF Navy
      doc.rect(0, 0, 210, 24, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(255, 255, 255);
      doc.text("Koneru Lakshmaiah Education Foundation", 14, 11);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(190, 205, 225);
      doc.text("Entire Institutional Faculty Directory · Combined Cluster 1 & Cluster 2", 14, 18);

      const allCourses = buckets.flatMap((b) => b.subjects);
      const rows = [];

      ["Cluster 1", "Cluster 2"].forEach((clst) => {
        faculty.forEach((person) => {
          person.subjects.forEach((subName) => {
            const matchedSub = allCourses.find((c) => c.name === subName);
            person.components.forEach((comp) => {
              rows.push([
                person.id,
                person.name,
                clst,
                sectionFor(matchedSub?.code || subName, person.id, comp, clst),
                `${comp} (${componentNames[comp] || comp})`,
                matchedSub?.code || "TBA",
                subName,
              ]);
            });
          });
        });
      });

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated on: ${today}  |  Combined Institutional Allocation  |  Total Records: ${rows.length}`, 14, 31);

      autoTable(doc, {
        startY: 35,
        head: [["EMP ID", "Faculty Member", "Cluster", "Section", "Comp", "Course Code", "Course Name"]],
        body: rows,
        theme: "striped",
        headStyles: { fillColor: [36, 52, 77], textColor: [255, 255, 255], fontSize: 8, fontStyle: "bold", halign: "left" },
        bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59], rowPageBreak: "avoid" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: 40, fontStyle: "bold" }, 2: { cellWidth: 20 }, 3: { cellWidth: 18 }, 4: { cellWidth: 20 }, 5: { cellWidth: 24 }, 6: { cellWidth: 40 } },
        margin: { left: 14, right: 14, bottom: 16 },
        didDrawPage: (data) => {
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(7.5);
          doc.setTextColor(148, 163, 184);
          doc.text(`Page ${data.pageNumber} of ${pageCount}  ·  KLEF Combined Faculty Directory (Clusters 1 & 2)`, 14, doc.internal.pageSize.height - 8);
        },
      });

      doc.save("KLEF-Faculty-Directory-Y24(3_2).pdf");
      setShowDownloadModal(false);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setIsDownloading(false);
    }
  };

  const rankLabels = ["First preference", "Second preference", "Third preference"];
  const subComponents = subject ? subject.components.filter((c) => c !== "L") : [];

  return (
    <>
      <PageHeading
        title="Faculty Preferences"
        description="Rank three faculty choices for Lecture. Each selected lecture section unlocks a dedicated sub-preference table to rank sub-sections (A, B, C) for Tutorial, Practical, and Skill."
        aside={
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="faculty-download-icon-btn"
              onClick={() => setShowDownloadModal(true)}
              title="Download Faculty Directory PDF"
              aria-label="Download Faculty Directory PDF"
            >
              <Download size={18} />
            </button>
            <button
              type="button"
              className="reset-action-pill"
              onClick={() => setShowResetAllModal(true)}
              title="Reset all faculty rankings across all subjects"
            >
              <RotateCcw size={13} />
              <span>Reset All Subjects</span>
            </button>
          </div>
        }
      />

      {resetStatus && (
        <div className="admin-feedback-banner feedback-success mb-4 animate-in fade-in">
          <CheckCircle2 size={18} />
          <div className="admin-feedback-body">
            <strong>{resetStatus}</strong>
          </div>
        </div>
      )}

      <div className="preference-layout">
        <aside className="selected-course-nav">
          <p className="eyebrow">Your selected subjects</p>
          {entries.map(({ bucket, subject: item }) => {
            const completed =
              item &&
              (prefs[`${item.code}-L`] || []).filter(Boolean).length === 3;
            const statusClass = !item
              ? "pending"
              : completed
                ? "completed"
                : "in-progress";

            return (
              <button
                key={bucket.id}
                className={`${activeEntry.bucket.id === bucket.id ? "active" : ""} ${statusClass}`}
                onClick={() => setActiveBucket(bucket.id)}
              >
                <span>{bucket.id}</span>
                <div>
                  <strong>{item?.name || "No subject selected"}</strong>
                  {item ? (
                    <small>
                      {item.code} · {item.credits} credits
                    </small>
                  ) : (
                    <small>Select a subject in {bucket.id} to continue</small>
                  )}
                </div>
                <b className={`status-pill ${statusClass}`}>
                  {!item
                    ? "Action required"
                    : completed
                      ? "Complete"
                      : "Pending"}
                </b>
              </button>
            );
          })}
        </aside>

        <section className="preference-content" key={activeEntry.bucket.id}>
          {!subject ? (
            <div className="preference-empty">
              <span>{activeEntry.bucket.id}</span>
              <h2>Course option not selected</h2>
              <p>
                You selected “None of the above” for this bucket. Return to Course Selection and
                choose a course before entering faculty preferences.
              </p>
              <Link to="/KLEF/3-2/Course-Bucket-Selection">Back to Course Selection</Link>
            </div>
          ) : (
            <>
              <header className="preference-subject-head">
                <div>
                  <div className="bucket-header-meta">
                    <span className="bucket-code-pill">{activeEntry.bucket.id}</span>
                    <span className="bucket-type-tag">{activeEntry.bucket.short}</span>
                  </div>
                  <h2>{activeEntry.bucket.title}</h2>
                  <p className="bucket-desc">
                    {subject.code} · {subject.credits} credits · Components:{" "}
                    {subject.components.map((c) => componentNames[c] || c).join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="reset-action-pill"
                    onClick={() => setShowResetCurrentModal(true)}
                    title={`Reset faculty rankings for ${subject.code} only`}
                  >
                    <RotateCcw size={12} />
                    <span>Reset {activeEntry.bucket.id}</span>
                  </button>

                  <div className="cohort-chip">
                    <div className="cohort-chip-top">
                      <span className="cohort-label">Assigned Cluster:</span>
                      <strong className="cohort-val">
                        {cluster === "Cluster 1" || cluster === "C 1" || cluster === "C1"
                          ? "C 1"
                          : cluster === "Cluster 2" || cluster === "C 2" || cluster === "C2"
                            ? "C 2"
                            : cluster?.replace(/Cluster\s*/i, "C ") || "C 2"}
                      </strong>
                    </div>
                    {subject?.ltps && (
                      <div className="cohort-ltps-grid-table" title="Lecture | Tutorial | Practical | Skill Credit Weight">
                        <div className="grid-row grid-head">
                          <span>L</span>
                          <span>T</span>
                          <span>P</span>
                          <span>S</span>
                        </div>
                        <div className="grid-row grid-body">
                          <span>{subject.ltps[0]}</span>
                          <span>{subject.ltps[1]}</span>
                          <span>{subject.ltps[2]}</span>
                          <span>{subject.ltps[3]}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </header>

              <div className="lecture-preference-card">
                <div className="card-heading">
                  <div>
                    <span className="eyebrow">Primary allocation</span>
                    <h3>Lecture faculty &amp; main section</h3>
                    <p>
                      Select three distinct faculty members in order of preference. Your choice sets
                      the section anchor for tutorials, practicals, and skills.
                    </p>
                  </div>
                </div>

                <div className="preference-selectors">
                  {rankLabels.map((label, rank) => {
                    const lecturePrefs = prefs[`${subject.code}-L`] || ["", "", ""];
                    const currentVal = lecturePrefs[rank] || "";
                    const excluded = lecturePrefs.filter((val, i) => i !== rank && Boolean(val));
                    const selectedFaculty = faculty.find((f) => f.id === currentVal);

                    return (
                      <div key={label} className="preference-rank-field">
                        <label>
                          <span className="rank-badge">{rank + 1}</span>
                          <span>{label}</span>
                        </label>
                        <PreferenceSelect
                          subjectCode={subject.code}
                          component="L"
                          cluster={cluster}
                          value={currentVal}
                          onChange={(val) => setPreference("L", rank, val)}
                          excludedIds={excluded}
                          placeholder={`Choose ${label.toLowerCase()}`}
                        />
                        {selectedFaculty && (
                          <div className="selected-faculty-chip">
                            <span className="faculty-badge">Section</span>
                            <strong>{sectionFor(subject.code, selectedFaculty.id, "L", cluster)}</strong>
                            <span className="faculty-name">{selectedFaculty.name}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {subComponents.length > 0 && (
                <div className="subcomponent-preferences">
                  <div className="card-heading">
                    <div>
                      <h3>Sub-component preference matrix</h3>
                      <p>
                        For each lecture choice, configure your preferred order for sub-sections.
                        Sub-section faculty are assigned by the department based on availability.
                      </p>
                    </div>
                  </div>

                  {rankLabels.map((label, lectureRank) => {
                    const lecturePrefs = prefs[`${subject.code}-L`] || ["", "", ""];
                    const lectureFacultyId = lecturePrefs[lectureRank];
                    const lectureFaculty = faculty.find((f) => f.id === lectureFacultyId);
                    const baseSec = lectureFaculty ? sectionBase(sectionFor(subject.code, lectureFaculty.id, "L", cluster)) : null;

                    if (!lectureFaculty) {
                      return (
                        <div key={label} className="subcomponent-tier-locked">
                          <div className="locked-header">
                            <span className="rank-badge muted">{lectureRank + 1}</span>
                            <strong>{label} sub-components locked</strong>
                          </div>
                          <p>
                            Select a faculty member for {label.toLowerCase()} above to unlock
                            tutorial, practical, and skill section preferences.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div key={label} className="subcomponent-tier-active">
                        <div className="tier-header">
                          <div className="tier-title">
                            <span className="rank-badge">{lectureRank + 1}</span>
                            <div>
                              <strong>{label}</strong>
                              <span>
                                {lectureFaculty.name} · Section {sectionFor(subject.code, lectureFaculty.id, "L", cluster)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="subcomponent-tables">
                          {subComponents.map((component) => {
                            const letters = ["A", "B", "C"];
                            const compName = componentNames[component] || component;
                            return (
                              <div key={component} className="subcomponent-table-wrap">
                                <div className="table-caption">
                                  <strong>{compName}</strong>
                                  <small>Rank 3 section options</small>
                                </div>
                                <table className="subcomponent-table">
                                  <thead>
                                    <tr>
                                      <th>Rank</th>
                                      <th>Section</th>
                                      <th>Assigned faculty</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {rankLabels.map((rankLabel, subRank) => {
                                      const currentSubVal =
                                        prefs[
                                        `${subject.code}-${component}-L${lectureRank + 1}-R${subRank + 1}`
                                        ] || "";
                                      const otherSubVals = [0, 1, 2]
                                        .filter((i) => i !== subRank)
                                        .map(
                                          (i) =>
                                            prefs[
                                            `${subject.code}-${component}-L${lectureRank + 1}-R${i + 1}`
                                            ],
                                        )
                                        .filter(Boolean);
                                      const availableLetters = letters.filter(
                                        (letter) => !otherSubVals.includes(letter),
                                      );
                                      const assignedFac = currentSubVal && baseSec
                                        ? getSubSectionFaculty(subject.code, baseSec, currentSubVal, component)
                                        : null;

                                      return (
                                        <tr key={rankLabel}>
                                          <td className="rank-col">
                                            <span>{subRank + 1}</span>
                                          </td>
                                          <td className="select-col">
                                            <select
                                              value={currentSubVal}
                                              onChange={(e) =>
                                                setSubPreference(
                                                  component,
                                                  lectureRank,
                                                  subRank,
                                                  e.target.value,
                                                )
                                              }
                                            >
                                              <option value="">Select sub-section</option>
                                              {availableLetters.map((letter) => {
                                                const optFac = baseSec
                                                  ? getSubSectionFaculty(subject.code, baseSec, letter, component)
                                                  : null;
                                                return (
                                                  <option key={letter} value={letter}>
                                                    S - {baseSec}{letter}{optFac ? ` • ${optFac.name} • ${optFac.id}` : ""}
                                                  </option>
                                                );
                                              })}
                                              {currentSubVal &&
                                                !availableLetters.includes(currentSubVal) && (() => {
                                                  const curFac = baseSec
                                                    ? getSubSectionFaculty(subject.code, baseSec, currentSubVal, component)
                                                    : null;
                                                  return (
                                                    <option value={currentSubVal}>
                                                      S - {baseSec}{currentSubVal}{curFac ? ` • ${curFac.name} • ${curFac.id}` : ""}
                                                    </option>
                                                  );
                                                })()}
                                            </select>
                                          </td>
                                          <td className="faculty-col">
                                            {assignedFac ? (
                                              <span className="faculty-name-assigned">
                                                {assignedFac.name}
                                              </span>
                                            ) : (
                                              <span className="faculty-pending">
                                                Select section
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Confirmation Modal for Resetting Single Subject Preferences */}
      {showResetCurrentModal && subject && (
        <OverlayPortal>
          <div className="modal-backdrop-centered" onClick={() => setShowResetCurrentModal(false)}>
            <div
              className="admin-confirm-dialog"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="admin-confirm-header">
                <div className="admin-confirm-icon-wrap">
                  <AlertTriangle size={24} className="text-amber-600" />
                </div>
                <div>
                  <h2>Reset {activeEntry.bucket.id}</h2>
                  <p>Clear faculty rankings for {subject.name}?</p>
                </div>
              </div>

              <div className="admin-confirm-body">
                <p className="text-sm text-slate-600">
                  This will clear all 1st, 2nd, and 3rd lecture faculty rankings and associated Tutorial, Practical, and Skill sub-section preferences for {subject.name} ({subject.code}). Other bucket preferences remain untouched.
                </p>
                <div className="admin-confirm-summary-box">
                  <div className="admin-confirm-row">
                    <span>Bucket &amp; Subject:</span>
                    <strong>{activeEntry.bucket.id} · {subject.code}</strong>
                  </div>
                  <div className="admin-confirm-row">
                    <span>Action:</span>
                    <span className="text-amber-700 font-semibold">Clear Single Subject Preferences</span>
                  </div>
                </div>
              </div>

              <div className="admin-confirm-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowResetCurrentModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary-btn danger-override"
                  onClick={handleResetCurrentSubjectPreferences}
                >
                  <RotateCcw size={15} />
                  <span>Confirm Reset</span>
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}

      {/* Confirmation Modal for Resetting All Faculty Preferences */}
      {showResetAllModal && (
        <OverlayPortal>
          <div className="modal-backdrop-centered" onClick={() => setShowResetAllModal(false)}>
            <div
              className="admin-confirm-dialog"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="admin-confirm-header">
                <div className="admin-confirm-icon-wrap">
                  <AlertTriangle size={24} className="text-rose-600" />
                </div>
                <div>
                  <h2>Reset All Faculty Preferences</h2>
                  <p>Are you sure you want to clear all faculty rankings across all subjects?</p>
                </div>
              </div>

              <div className="admin-confirm-body">
                <p className="text-sm text-slate-600">
                  This will clear all 1st, 2nd, and 3rd lecture choices and sub-section preferences across all your enrolled courses.
                </p>
                <div className="admin-confirm-summary-box">
                  <div className="admin-confirm-row">
                    <span>Target:</span>
                    <strong>All 7 Course Buckets</strong>
                  </div>
                  <div className="admin-confirm-row">
                    <span>Action:</span>
                    <span className="text-rose-700 font-semibold">Clear All Preferences</span>
                  </div>
                </div>
              </div>

              <div className="admin-confirm-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowResetAllModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary-btn danger-override"
                  onClick={handleResetAllFacultyPreferences}
                >
                  <RotateCcw size={15} />
                  <span>Confirm Reset All</span>
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}

      {/* Faculty Directory Download Options Modal */}
      {showDownloadModal && (
        <OverlayPortal>
          <div className="modal-backdrop-centered" onClick={() => !isDownloading && setShowDownloadModal(false)}>
            <div
              className="faculty-download-modal-dialog"
              style={{
                maxWidth: "680px",
                width: "92%",
                borderRadius: "16px",
                padding: "1.5rem 1.75rem",
                boxShadow: "0 20px 50px -10px rgba(15, 23, 42, 0.28)",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                boxSizing: "border-box",
              }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3">
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      background: "#fef3c7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <FileText size={20} className="text-amber-700" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a", margin: 0, lineHeight: 1.25 }}>
                      Faculty Directory Export
                    </h2>
                    <p style={{ fontSize: "0.8rem", color: "#64748b", margin: "2px 0 0 0" }}>
                      Choose your preferred export scope
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#94a3b8",
                    cursor: "pointer",
                    padding: "4px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "6px",
                  }}
                  onClick={() => setShowDownloadModal(false)}
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Notice Box */}
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fef3c7",
                  borderRadius: "10px",
                  padding: "0.75rem 1rem",
                  fontSize: "0.8rem",
                  lineHeight: 1.45,
                  color: "#92400e",
                  marginBottom: "1rem",
                }}
              >
                <strong style={{ color: "#78350f" }}>Notice:</strong> This faculty directory is customized exclusively for your registration (<strong>{studentId || "2400030009"}</strong>). It is sorted and filtered specifically by your eligible courses and section cohort, rather than the global generic directory.
              </div>

              {/* Description text */}
              <p style={{ fontSize: "0.8rem", color: "#64748b", marginBottom: "1rem", lineHeight: 1.4 }}>
                You can download your personalized cohort directory or export the entire university catalog across all clusters:
              </p>

              {/* Action Buttons: Wide Horizontal/Rectangular layout */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.75rem" }}>
                <button
                  type="button"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "0.75rem 1.25rem",
                    borderRadius: "10px",
                    background: "#d97706",
                    color: "#ffffff",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(217, 119, 6, 0.25)",
                    transition: "all 0.15s ease",
                  }}
                  onClick={handleDownloadMyFacultyDirectory}
                  disabled={isDownloading}
                >
                  <Download size={16} />
                  <span>{isDownloading ? "Generating PDF…" : "Download My Directory"}</span>
                </button>

                <button
                  type="button"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "0.75rem 1.25rem",
                    borderRadius: "10px",
                    background: "#f8fafc",
                    color: "#334155",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    border: "1px solid #cbd5e1",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                  onClick={handleDownloadEntireFacultyDirectory}
                  disabled={isDownloading}
                >
                  <Users size={16} />
                  <span>{isDownloading ? "Generating PDF…" : "Download Entire Directory"}</span>
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </>
  );
}
