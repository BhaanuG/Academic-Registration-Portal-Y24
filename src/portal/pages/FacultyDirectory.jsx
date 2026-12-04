import { useState, useMemo } from "react";
import PageHeading from "../components/common/PageHeading";
import { useFaculty } from "../hooks/useFaculty";
import { buckets, componentNames, faculty, sectionFor } from "../services/academicData";
import { Search, UserRound, ArrowUpDown, Filter, BookOpen, Layers, X, Download, FileText, Users } from "lucide-react";
import OverlayPortal from "../components/common/OverlayPortal";
import {
  exportMyFacultyDirectoryPdf,
  exportEntireFacultyDirectoryPdf,
} from "../services/facultyDirectoryPdfService";
import Select from "../components/common/Select";

export default function FacultyDirectory({ studentId, cluster, selections = {} }) {
  const [query, setQuery] = useState("");
  const [courseCode, setCourseCode] = useState("All courses");
  const [component, setComponent] = useState("All components");
  const [facultyOrder, setFacultyOrder] = useState("asc");
  const [isExporting, setIsExporting] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const facultyList = useFaculty(facultyOrder);

  // Determine student's enrolled courses:
  // 1. If student has chosen selections in each bucket, use their selected courses.
  // 2. Otherwise default to the bucket's course allocated to the student's cluster cohort.
  const studentCourses = useMemo(() => {
    return buckets
      .map((bucket) => {
        const selectedCode = selections[bucket.id];
        let matched = null;
        if (selectedCode) {
          matched = bucket.subjects.find((s) => s.code === selectedCode);
        }
        const subject = matched || bucket.subjects[0];
        return subject ? { ...subject, bucketId: bucket.id } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [selections]);

  const studentCourseNames = useMemo(() => {
    return new Set(studentCourses.map((c) => c.name));
  }, [studentCourses]);

  const directoryRows = useMemo(() => {
    return facultyList
      .flatMap((person) =>
        person.subjects
          .filter((subjectName) => studentCourseNames.has(subjectName))
          .flatMap((subjectName) => {
            const subject = studentCourses.find((item) => item.name === subjectName);
            return person.components.map((teachingComponent) => ({
              person,
              subjectName,
              subject,
              teachingComponent,
            }));
          }),
      )
      .filter(({ person, subjectName, subject, teachingComponent }) => {
        const text =
          `${person.name} ${person.id} ${subject?.code || ""} ${subjectName} ${teachingComponent} ${componentNames[teachingComponent]}`.toLowerCase();
        return (
          text.includes(query.toLowerCase()) &&
          (courseCode === "All courses" || subject?.code === courseCode) &&
          (component === "All components" || teachingComponent === component)
        );
      });
  }, [facultyList, studentCourses, studentCourseNames, query, courseCode, component]);

  const hasActiveFilters = query.trim() !== "" || courseCode !== "All courses" || component !== "All components";

  // Export exclusive student faculty directory
  const handleDownloadMyFacultyDirectory = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportMyFacultyDirectoryPdf({
        studentId,
        cluster,
        faculty,
        buckets,
        selections,
        sectionFor,
        componentNames,
      });
      setShowDownloadModal(false);
    } catch (err) {
      console.error("PDF generation error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  // Export combined entire faculty directory (Cluster 1 + Cluster 2)
  const handleDownloadEntireFacultyDirectory = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportEntireFacultyDirectoryPdf({
        studentId,
        faculty,
        buckets,
        sectionFor,
        componentNames,
      });
      setShowDownloadModal(false);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="faculty-directory-page">
      <PageHeading
        title="Faculty Information"
        description="Search and inspect faculty allocations, teaching components (L, T, P, S), and section distributions across all offered semester courses."
        aside={
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="faculty-download-icon-btn"
              onClick={() => setShowDownloadModal(true)}
              disabled={isExporting}
              title="Download Faculty Directory PDF"
              aria-label="Download Faculty Directory PDF"
            >
              <Download size={18} />
            </button>
          </div>
        }
      />

      {/* Directory Filter Bar */}
      <div className="admin-filter-bar">
        <div className="admin-search-box">
          <Search size={16} className="text-slate-400" />
          <input
            type="text"
            placeholder="Search by faculty name, EMP ID, or course…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="admin-search-input"
          />
          {query && (
            <button
              type="button"
              className="text-slate-400 hover:text-slate-600"
              onClick={() => setQuery("")}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="admin-select-filter">
          <Select
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            className="admin-filter-select"
          >
            <option value="All courses">All Enrolled Courses</option>
            {studentCourses.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} · {item.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="admin-select-filter">
          <Select
            value={component}
            onChange={(e) => setComponent(e.target.value)}
            className="admin-filter-select"
          >
            <option value="All components">All Components (L, T, P, S)</option>
            {Object.entries(componentNames).map(([key, name]) => (
              <option key={key} value={key}>
                {key} — {name}
              </option>
            ))}
          </Select>
        </div>

        <div className="admin-select-filter">
          <Select
            value={facultyOrder}
            onChange={(e) => setFacultyOrder(e.target.value)}
            className="admin-filter-select"
          >
            <option value="asc">Name · A → Z</option>
            <option value="desc">Name · Z → A</option>
          </Select>
        </div>

        <div className="admin-filter-meta">
          {hasActiveFilters && (
            <button
              type="button"
              className="admin-clear-filter-btn"
              onClick={() => {
                setQuery("");
                setCourseCode("All courses");
                setComponent("All components");
              }}
            >
              Reset filters
            </button>
          )}
          <span className="admin-record-counter">
            {directoryRows.length} {directoryRows.length === 1 ? "Record" : "Records"}
          </span>
        </div>
      </div>

      {/* Directory Table */}
      <div className="admin-table-container">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th style={{ width: "9%" }}>Bucket No.</th>
              <th style={{ width: "13%" }}>Course Code</th>
              <th style={{ width: "22%" }}>Name of the Course</th>
              <th style={{ width: "12%" }}>Section Number</th>
              <th style={{ width: "14%" }}>Delivery Component</th>
              <th style={{ width: "10%" }}>EMP ID</th>
              <th style={{ width: "20%" }}>Name of the Faculty</th>
            </tr>
          </thead>
          <tbody>
            {directoryRows.map(({ person, subjectName, subject, teachingComponent }, idx) => (
              <tr key={`${person.id}-${subjectName}-${teachingComponent}-${idx}`} className="admin-table-row">
                <td>
                  <span className="font-mono text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    {subject?.bucketId || "—"}
                  </span>
                </td>
                <td>
                  <span className="font-mono text-xs text-blue-700 font-medium">
                    {subject?.code || "TBA"}
                  </span>
                </td>
                <td>
                  <span className="text-xs text-slate-700 font-medium">{subjectName}</span>
                </td>
                <td>
                  <span className="font-semibold text-slate-800 text-xs">
                    {sectionFor(subject?.code || subjectName, person.id, teachingComponent, cluster || "Cluster 2")}
                  </span>
                </td>
                <td>
                  <span className="badge-component-tag" title={componentNames[teachingComponent]}>
                    {teachingComponent}
                  </span>
                </td>
                <td>
                  <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                    {person.id}
                  </span>
                </td>
                <td>
                  <strong className="text-slate-900 font-semibold text-sm">{person.name}</strong>
                </td>
              </tr>
            ))}

            {!directoryRows.length && (
              <tr>
                <td colSpan={7} className="admin-table-empty">
                  No faculty allocations match your active search or filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Faculty Directory Download Options Modal */}
      {showDownloadModal && (
        <OverlayPortal>
          <div className="modal-backdrop-centered" onClick={() => !isExporting && setShowDownloadModal(false)}>
            <div
              className="faculty-download-modal-dialog"
              style={{
                maxWidth: "620px",
                width: "92%",
                borderRadius: "20px",
                padding: "1.25rem 1.5rem",
                boxShadow: "0 25px 60px -15px rgba(15, 23, 42, 0.35)",
                background: "#ffffff",
                border: "none",
                boxSizing: "border-box",
              }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3.5">
                  <div
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "14px",
                      background: "#fef3c7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <FileText size={22} className="text-amber-700" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a", margin: 0, lineHeight: 1.25 }}>
                      Faculty Directory Export
                    </h2>
                    <p style={{ fontSize: "0.8125rem", color: "#64748b", margin: "2px 0 0 0" }}>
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
                    borderRadius: "8px",
                  }}
                  onClick={() => setShowDownloadModal(false)}
                  aria-label="Close dialog"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Notice Box */}
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "16px",
                  padding: "0.875rem 1.25rem",
                  fontSize: "0.78rem",
                  lineHeight: 1.5,
                  color: "#92400e",
                  marginBottom: "1.25rem",
                }}
              >
                <strong style={{ color: "#78350f" }}>Notice:</strong> This faculty directory is customized exclusively for your registration (<strong>{studentId || "2300030001"}</strong>). It is sorted and filtered specifically by your eligible courses and section cohort, rather than the global generic directory.
              </div>

              {/* Description text */}
              <p style={{ fontSize: "0.8125rem", color: "#64748b", marginBottom: "1.25rem", lineHeight: 1.45 }}>
                You can download your personalized cohort directory or export the entire university catalog across all clusters:
              </p>

              {/* Stacked Action Buttons */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <button
                  type="button"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "0.875rem 1.25rem",
                    borderRadius: "14px",
                    background: "#d97706",
                    color: "#ffffff",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(217, 119, 6, 0.25)",
                    transition: "all 0.15s ease",
                  }}
                  onClick={handleDownloadMyFacultyDirectory}
                  disabled={isExporting}
                >
                  <Download size={16} />
                  <span>{isExporting ? "Generating PDF…" : "Download My Faculty Directory"}</span>
                </button>

                <button
                  type="button"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "0.875rem 1.25rem",
                    borderRadius: "14px",
                    background: "#f8fafc",
                    color: "#334155",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    border: "1px solid #e2e8f0",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                  onClick={handleDownloadEntireFacultyDirectory}
                  disabled={isExporting}
                >
                  <Users size={16} />
                  <span>{isExporting ? "Generating PDF…" : "Download Entire Faculty Directory"}</span>
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
