/**
 * Shared Faculty Directory PDF Exporter
 * Styled with official platform branding:
 * - KLEF University Logo
 * - Platform Amber / Warm Golden-Orange headers
 * - Clean metadata, striped tables and pagination
 */

async function getLogoBase64() {
  try {
    const response = await fetch("/assets/klef-logo.png");
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
}

export async function exportMyFacultyDirectoryPdf({
  studentId,
  cluster,
  faculty,
  buckets,
  selections = {},
  sectionFor,
  componentNames,
}) {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default || autoTableModule;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const currentCluster = cluster || "Cluster 2";
  const clusterSlug = currentCluster.toLowerCase().includes("1") ? "Cluster-1" : "Cluster-2";
  const logoDataUrl = await getLogoBase64();

  // 1. Top Decorative Brand Bar (Light Warm Orange / Amber)
  doc.setFillColor(217, 119, 6); // Amber 600
  doc.rect(0, 0, 210, 4, "F");

  // 2. Main Brand Header Background (Warm Soft Cream / Light Amber Wash)
  doc.setFillColor(255, 251, 235); // Amber 50
  doc.rect(0, 4, 210, 28, "F");

  // Bottom border of banner (Golden Yellow line)
  doc.setFillColor(252, 211, 77); // Amber 300
  doc.rect(0, 31.5, 210, 0.5, "F");

  // Add University Logo if available
  if (logoDataUrl) {
    try {
      // 1024 x 427 aspect ratio ~ 2.4 : 1
      doc.addImage(logoDataUrl, "PNG", 14, 7, 44, 18.5);
    } catch {}
  }

  // Header Title & Academic Metadata (positioned neatly beside logo)
  const textLeft = logoDataUrl ? 64 : 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(146, 64, 14); // Deep Amber 800
  doc.text("Koneru Lakshmaiah Education Foundation", textLeft, 13);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(180, 83, 9); // Amber 700
  doc.text("ACADEMIC REGISTRATION PORTAL · Y24 BATCH (3/2)", textLeft, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(120, 113, 108); // Stone 500
  doc.text(
    `Personalized Faculty Directory · Registration: ${studentId || "Student"} (${currentCluster})`,
    textLeft,
    25
  );

  // 3. Sub-Meta Bar (Generated Date & Cohort Stamp)
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  // Calculate enrolled student courses strictly based on bucket selection / assigned cluster courses
  const studentCourses = (buckets || [])
    .map((bucket) => {
      const selectedCode = selections[bucket.id];
      if (selectedCode) {
        const matched = bucket.subjects.find((s) => s.code === selectedCode);
        if (matched) return matched;
      }
      return bucket.subjects[0];
    })
    .filter(Boolean);
  const studentCourseNames = new Set(studentCourses.map((c) => c.name));

  const rows = faculty.flatMap((person) =>
    person.subjects
      .filter((subName) => studentCourseNames.has(subName))
      .flatMap((subName) => {
        const matchedSub = studentCourses.find((c) => c.name === subName);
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

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Export Date: ${today}  |  Registration No: ${studentId || "Student"}  |  Cohort: ${currentCluster}  |  Allocations: ${rows.length}`,
    14,
    38
  );

  // 4. Data Table with Platform Light Orange / Amber Header Styling
  autoTable(doc, {
    startY: 42,
    head: [["EMP ID", "Faculty Member", "Section", "Component", "Course Code", "Course Name"]],
    body: rows,
    theme: "striped",
    headStyles: {
      fillColor: [217, 119, 6], // Platform Amber 600
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: "bold",
      halign: "left",
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
      rowPageBreak: "avoid",
    },
    alternateRowStyles: {
      fillColor: [255, 253, 245], // Subtle warm amber/yellow wash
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
        `Page ${data.pageNumber} of ${pageCount}  ·  Exclusively for ${studentId || "Student"} (${currentCluster})  ·  KLEF Academic Portal`,
        14,
        doc.internal.pageSize.height - 8
      );
    },
  });

  doc.save(`KLEF-Faculty-Directory-${clusterSlug}(3_2).pdf`);
}

export async function exportEntireFacultyDirectoryPdf({
  studentId,
  faculty,
  buckets,
  sectionFor,
  componentNames,
}) {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default || autoTableModule;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const logoDataUrl = await getLogoBase64();

  // 1. Top Decorative Brand Bar (Light Warm Orange / Amber)
  doc.setFillColor(217, 119, 6); // Amber 600
  doc.rect(0, 0, 210, 4, "F");

  // 2. Main Brand Header Background (Warm Soft Cream / Light Amber Wash)
  doc.setFillColor(255, 251, 235); // Amber 50
  doc.rect(0, 4, 210, 28, "F");

  // Bottom border of banner
  doc.setFillColor(252, 211, 77); // Amber 300
  doc.rect(0, 31.5, 210, 0.5, "F");

  // Add University Logo if available
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, "PNG", 14, 7, 44, 18.5);
    } catch {}
  }

  // Header Title & Academic Metadata
  const textLeft = logoDataUrl ? 64 : 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(146, 64, 14); // Deep Amber 800
  doc.text("Koneru Lakshmaiah Education Foundation", textLeft, 13);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(180, 83, 9); // Amber 700
  doc.text("ACADEMIC REGISTRATION PORTAL · Y24 BATCH (3/2)", textLeft, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(120, 113, 108); // Stone 500
  doc.text(
    "Entire Institutional Faculty Directory · Combined Cluster 1 & Cluster 2",
    textLeft,
    25
  );

  // 3. Sub-Meta Bar
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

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
  doc.text(
    `Export Date: ${today}  |  Combined Institutional Allocation  |  Total Records: ${rows.length}`,
    14,
    38
  );

  // 4. Data Table with Platform Light Orange / Amber Header Styling
  autoTable(doc, {
    startY: 42,
    head: [["EMP ID", "Faculty Member", "Cluster", "Section", "Comp", "Course Code", "Course Name"]],
    body: rows,
    theme: "striped",
    headStyles: {
      fillColor: [217, 119, 6], // Platform Amber 600
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: "bold",
      halign: "left",
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
      rowPageBreak: "avoid",
    },
    alternateRowStyles: {
      fillColor: [255, 253, 245], // Subtle warm amber/yellow wash
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 40, fontStyle: "bold" },
      2: { cellWidth: 20 },
      3: { cellWidth: 18 },
      4: { cellWidth: 20 },
      5: { cellWidth: 24 },
      6: { cellWidth: 40 },
    },
    margin: { left: 14, right: 14, bottom: 16 },
    didDrawPage: (data) => {
      const pageCount = doc.internal.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}  ·  KLEF Combined Faculty Directory (Clusters 1 & 2)  ·  KLEF Academic Portal`,
        14,
        doc.internal.pageSize.height - 8
      );
    },
  });

  doc.save("KLEF-Faculty-Directory-Y24(3_2).pdf");
}
