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
        <strong className="specialization-value">{specialization || "—"}</strong>
      </section>

      <div className="cluster-grid">
        {clusters.map((item) => {
          const isAssigned = pending === item.name;
          return (
            <div
              key={item.id}
              className={`cluster-card ${isAssigned ? "selected" : "unselected"}`}
            >
              <div className="cluster-card-header">
                {isAssigned ? (
                  <span className="cluster-badge cluster-badge-assigned">
                    <Lock size={12} /> Assigned Cohort
                  </span>
                ) : (
                  <span className="cluster-badge cluster-badge-neutral">
                    <Lock size={12} /> Alternative Track
                  </span>
                )}
                <span className={`cluster-radio-indicator ${isAssigned ? "is-selected" : ""}`}>
                  {isAssigned && <Check size={13} strokeWidth={3} />}
                </span>
              </div>

              <div className="cluster-body">
                <div className="cluster-title-row">
                  <div>
                    <h3 className="cluster-card-name">{item.name}</h3>
                    <span className="cluster-card-sub">Fixed by specialization</span>
                  </div>
                  <div className="cluster-range-pill">
                    <span>Range</span>
                    <em>{item.range}</em>
                  </div>
                </div>

                <div className="cluster-tracks-box">
                  <div className="cluster-tracks-label">
                    <span>Applicable Specializations ({item.specializations.length})</span>
                  </div>
                  <div className="cluster-tracks-list">
                    {item.specializations.map((spec) => {
                      const isMatch = specialization.toUpperCase() === spec.toUpperCase();
                      return (
                        <span
                          key={spec}
                          className={`cluster-spec-chip ${isMatch ? "chip-active" : ""}`}
                        >
                          {spec}
                        </span>
                      );
                    })}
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
