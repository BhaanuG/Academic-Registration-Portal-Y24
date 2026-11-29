import { useState, useMemo } from "react";
import PageHeading from "../components/common/PageHeading";
import { findStudentById } from "../services/studentData";
import { ArrowLeft, Check, Info, Lock } from "lucide-react";

export default function ClusterSelection({ studentId, cluster, setCluster, goTo }) {
  const student = useMemo(() => findStudentById(studentId), [studentId]);
  const specialization = student?.specialization && student.specialization.trim()
    ? student.specialization
    : "";
  
  // Fixed cluster mapping based on specialization
  const fixedCluster = student?.cluster || cluster || "Cluster 2";
  const pending = fixedCluster;

  const clusters = [
    {
      id: "Cluster 1",
      name: "Cluster 1",
      range: "S1 — S50",
      description: "Section range 1 through 50 allocated for AI, Data Science & UX specializations.",
      specializations: [
        "AI & Autonomous Systems",
        "AI for Computational Intelligence",
        "AI Systems for Visual Intelligence",
        "Cyber Security & Blockchain Technology",
        "Data Engineering for AI",
        "Data Science & Big Data Analytics",
        "Game Development & UX Design"
      ]
    },
    {
      id: "Cluster 2",
      name: "Cluster 2",
      range: "S51 — S100",
      description: "Section range 51 through 100 allocated for Cloud & Generative AI specializations.",
      specializations: [
        "Cloud & Edge Computing",
        "Cloud Infrastructure Design & Engineering",
        "Cloud Native Application Engineering & DevOps",
        "Generative AI & Machine Learning",
        "Generative AI for Agentic and Multi-Modal Intelligence"
      ]
    },
  ];

  return (
    <div className="cluster-selection-workspace">
      <PageHeading
        title="Cluster Allocation"
        description="Your academic cluster is fixed by university policy based on your declared specialization track."
        aside={
          <div className="status-stamp">
            <span>ASSIGNED COHORT</span>
            <strong>{pending}</strong>
          </div>
        }
      />

      <section className="specialization-banner">
        <span className="specialization-tag">
          Your Specialization
        </span>
        <strong>{specialization || "—"}</strong>
      </section>

      <div className="cluster-grid">
        {clusters.map((item) => {
          const isAssigned = pending === item.name;
          return (
            <div
              key={item.id}
              className={`cluster-card ${isAssigned ? "selected" : "opacity-60 cursor-not-allowed"}`}
              style={!isAssigned ? { opacity: 0.65, cursor: "not-allowed", filter: "grayscale(15%)" } : {}}
            >
              <div className="cluster-card-header">
                {isAssigned ? (
                  <span className="cluster-badge bg-emerald-50 text-emerald-800 border-emerald-300 inline-flex items-center gap-1 font-bold">
                    <Lock size={12} /> Assigned Cohort
                  </span>
                ) : (
                  <span className="cluster-badge cluster-badge-neutral inline-flex items-center gap-1 text-slate-500">
                    <Lock size={12} /> Other Specialization Track
                  </span>
                )}
                <span className={`cluster-radio-indicator ${isAssigned ? "is-selected" : ""}`}>
                  {isAssigned && <Check size={14} strokeWidth={3} />}
                </span>
              </div>

              <div className="cluster-body">
                <div className="cluster-title-row">
                  <strong>{item.name}</strong>
                  <div className="cluster-range-pill">
                    <span>Range</span>
                    <em>{item.range}</em>
                  </div>
                </div>
                <p className="cluster-desc">{item.description}</p>
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Covered Tracks ({item.specializations.length})
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {item.specializations.map((spec) => (
                      <span
                        key={spec}
                        className={`text-[10px] px-2 py-0.5 rounded ${
                          specialization.toUpperCase() === spec.toUpperCase()
                            ? "bg-amber-100 text-amber-900 font-bold border border-amber-300"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="cluster-notice">
        <div className="notice-icon-wrap">
          <Info size={16} className="text-amber-600" />
        </div>
        <span>
          Your cluster is permanently locked to <strong>{pending}</strong> according to your academic specialization (<strong>{specialization || "Enrolled Track"}</strong>).
          All course buckets and faculty preferences automatically load allocations corresponding strictly to this cluster.
        </span>
      </div>

      <div className="cluster-actions">
        <button
          type="button"
          className="secondary-btn"
          onClick={() => goTo("overview")}
        >
          <ArrowLeft size={15} />
          <span>Back to Overview</span>
        </button>
        <button
          type="button"
          className="primary-btn"
          onClick={() => {
            setCluster(pending);
            goTo("subjects");
          }}
        >
          <span>Continue to Subject Selection ({pending})</span>
          <Check size={16} />
        </button>
      </div>
    </div>
  );
}
