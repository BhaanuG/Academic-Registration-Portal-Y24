import { useState } from "react";
import { FileText, ArrowRight, Check } from "lucide-react";
import OverlayPortal from "./OverlayPortal";

export default function RegistrationGuidelinesModal({ specialization, onProceed }) {
  const [agreed, setAgreed] = useState(false);

  return (
    <OverlayPortal>
      <div
        className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guidelines-modal-title"
      >
        <div className="w-full max-w-[940px] overflow-hidden rounded-2xl bg-white shadow-2xl border border-amber-200/70">
          {/* Header Banner */}
          <div className="flex items-center gap-3.5 bg-gradient-to-r from-[#c25900] to-[#d97706] px-6 py-3.5 text-white">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25">
              <FileText size={20} className="text-white" />
            </div>
            <div>
              <h2 id="guidelines-modal-title" className="text-lg font-bold tracking-tight text-white">
                Registration Guidelines
              </h2>
              <p className="text-xs text-amber-100">Read each instruction carefully</p>
            </div>
          </div>

          {/* Body */}
          <div className="max-h-[min(72vh,calc(100dvh-200px))] overflow-y-auto px-6 py-4 space-y-2 text-[13.5px] text-slate-700">
            <div className="flex items-center gap-3 px-2 py-1">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                1
              </span>
              <p>
                You <strong className="text-slate-900">MUST</strong> clear all your{" "}
                <strong className="text-slate-900">fee dues</strong> as per university norms.
              </p>
            </div>

            <div className="flex items-center gap-3 px-2 py-1">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                2
              </span>
              <p>
                You <strong className="text-slate-900">MUST</strong> do the registration only in the{" "}
                <strong className="text-slate-900">presence of your counsellor</strong> through Microsoft Teams.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50/90 px-3 py-2.5 border-l-4 border-l-amber-500">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white">
                3
              </span>
              <p className="font-medium text-slate-800">
                Your Specialization:{" "}
                <strong className="font-bold uppercase text-slate-900">
                  {specialization || "ENROLLED TRACK"}
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-3 px-2 py-1">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                4
              </span>
              <p>
                You <strong className="text-slate-900">MUST</strong> choose all courses from the same cluster.
              </p>
            </div>

            <div className="flex items-center gap-3 px-2 py-1">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                5
              </span>
              <p>
                For <strong className="text-slate-900">Cluster-1</strong> sections range from{" "}
                <strong className="text-slate-900">S1 to S50</strong> and for{" "}
                <strong className="text-slate-900">Cluster-2</strong> sections range from{" "}
                <strong className="text-slate-900">S51 to S100</strong>.
              </p>
            </div>

            <div className="flex items-center gap-3 px-2 py-1">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                6
              </span>
              <p>
                You <strong className="text-slate-900">MUST</strong> do the registration in ERP only referring to this portal.
              </p>
            </div>

            <div className="flex items-center gap-3 px-2 py-1">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                7
              </span>
              <p>
                You <strong className="text-slate-900">MUST</strong> click on{" "}
                <strong className="text-slate-900">Save in ERP</strong> as the{" "}
                <strong className="text-slate-900">final step</strong> of registration.
              </p>
            </div>

            <div className="flex items-center gap-3 px-2 py-1">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                8
              </span>
              <p>
                For account security, please{" "}
                <strong className="text-slate-900">change your default password</strong> in the{" "}
                <strong className="text-slate-900">My Profile</strong> page.
              </p>
            </div>

            {/* Agreement Checkbox */}
            <label className="mt-4 flex cursor-pointer items-center gap-3.5 rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 transition hover:bg-amber-50">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="sr-only"
              />
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${
                  agreed
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-amber-500 bg-white"
                }`}
              >
                {agreed && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="text-[13px] font-medium text-amber-950 leading-snug">
                I have read and understood all the registration instructions above and agree to follow the university guidelines for course registration.
              </span>
            </label>
          </div>

          {/* Footer Action */}
          <div className="flex justify-center border-t border-slate-100 bg-slate-50/60 px-6 py-4">
            <button
              type="button"
              disabled={!agreed}
              onClick={onProceed}
              className={`inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold transition ${
                agreed
                  ? "bg-amber-600 text-white shadow-md hover:bg-amber-700 cursor-pointer"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              <span>Proceed</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
}
