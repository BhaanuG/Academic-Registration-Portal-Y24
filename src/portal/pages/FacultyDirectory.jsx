import { useState, useMemo } from "react";
import PageHeading from "../components/common/PageHeading";
import { useFaculty } from "../hooks/useFaculty";
import { buckets, componentNames, faculty, sectionFor } from "../services/academicData";
import { Search, UserRound, ArrowUpDown, Filter, BookOpen, Layers, X, Download, FileText, Users } from "lucide-react";
import OverlayPortal from "../components/common/OverlayPortal";

export default function FacultyDirectory({ studentId, cluster }) {
  const [query, setQuery] = useState("");
  const [courseCode, setCourseCode] = useState("All courses");
  const [component, setComponent] = useState("All components");
  const [facultyOrder, setFacultyOrder] = useState("asc");
  const [isExporting, setIsExporting] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const facultyList = useFaculty(facultyOrder);
  const courses = useMemo(() => {
    return buckets
      .flatMap((bucket) => bucket.subjects)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const directoryRows = useMemo(() => {
    return facultyList
      .flatMap((person) =>
        person.subjects.flatMap((subjectName) => {
          const subject = courses.find((item) => item.name === subjectName);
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
  }, [facultyList, courses, query, courseCode, component]);

  const hasActiveFilters = query.trim() !== "" || courseCode !== "All courses" || component !== "All components";

  // Export exclusive student faculty directory
  const handleDownloadMyFacultyDirectory = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { jsPDF } = await import("jspdf");
      const autoTableModule = await import("jspdf-autotable");
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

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
      const today = new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });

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
        headStyles: {
          fillColor: [36, 52, 77],
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: "bold",
          halign: "left",
        },
        bodyStyles: {
          fontSize: 7.5,
          textColor: [30, 41, 59],
          rowPageBreak: "avoid",
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        columnStyles: {
          0: { cellWidth: 22 },
          1: { cellWidth: 46, fontStyle: "bold" },
          2: { cellWidth: 20 },
          3: { cellWidth: 32 },
          4: { cellWidth: 24 },
          5: { cellWidth: 46 },
        },
        margin: { left: 14, right: 14, bottom: 16 },
        didDrawPage: (data) => {
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(7.5);
          doc.setTextColor(148, 163, 184);
          doc.text(
            `Page ${data.pageNumber} of ${pageCount}  ·  Exclusively for ${studentId || "Student"} (${currentCluster})  ·  KLEF`,
            14,
            doc.internal.pageSize.height - 8
          );
        },
      });

      const clusterSlug = currentCluster.toLowerCase().includes("1") ? "Cluster-1" : "Cluster-2";
      doc.save(`KLEF-Faculty-Directory-${clusterSlug}(3_2).pdf`);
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
          <select
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            className="admin-filter-select"
          >
            <option value="All courses">All Courses</option>
            {courses.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} · {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-select-filter">
          <select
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
          </select>
        </div>

        <div className="admin-select-filter">
          <select
            value={facultyOrder}
            onChange={(e) => setFacultyOrder(e.target.value)}
            className="admin-filter-select"
          >
            <option value="asc">Name · A → Z</option>
            <option value="desc">Name · Z → A</option>
          </select>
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
              <th style={{ width: "14%" }}>EMP ID</th>
              <th style={{ width: "24%" }}>Faculty Member</th>
              <th style={{ width: "12%" }}>Section</th>
              <th style={{ width: "14%" }}>Component</th>
              <th style={{ width: "14%" }}>Course Code</th>
              <th style={{ width: "22%" }}>Course Name</th>
            </tr>
          </thead>
          <tbody>
            {directoryRows.map(({ person, subjectName, subject, teachingComponent }) => (
              <tr key={`${person.id}-${subjectName}-${teachingComponent}`} className="admin-table-row">
                <td>
                  <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                    {person.id}
                  </span>
                </td>
                <td>
                  <strong className="text-slate-900 font-semibold text-sm">{person.name}</strong>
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
                  <span className="font-mono text-xs text-blue-700 font-medium">
                    {subject?.code || "TBA"}
                  </span>
                </td>
                <td>
                  <span className="text-xs text-slate-700 font-medium">{subjectName}</span>
                </td>
              </tr>
            ))}

            {!directoryRows.length && (
              <tr>
                <td colSpan={6} className="admin-table-empty">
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
                  disabled={isExporting}
                >
                  <Download size={16} />
                  <span>{isExporting ? "Generating PDF…" : "Download My Directory"}</span>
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
                  disabled={isExporting}
                >
                  <Users size={16} />
                  <span>{isExporting ? "Generating PDF…" : "Download Entire Directory"}</span>
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
