import { KeyRound, Phone, ExternalLink } from "lucide-react";
import OverlayPortal from "./OverlayPortal";

const SUPPORT_TEMPLATE = `Hi,

My name is [Your Name], and my Student ID is [Your Student ID]. I am a student at KL University. While trying to log in to the Academic Registration Portal, I tried using both 01 January 2007 and my official Date of Birth as recorded in the university records, but I was unable to sign in.

My actual Date of Birth is [Your DOB]. Kindly assist me in updating or resetting my password.

Thank you.`;

export default function PasswordSupportModal({ onClose }) {
  const whatsappUrl = `https://wa.me/918897402707?text=${encodeURIComponent(SUPPORT_TEMPLATE)}`;

  return (
    <OverlayPortal>
      <div
        className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-support-title"
        onClick={onClose}
      >
        <div
          className="w-full max-w-[700px] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center gap-3.5 bg-[#ea580c] px-6 py-4 text-white">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 border border-white/25">
              <KeyRound size={20} className="text-white" />
            </div>
            <div>
              <h2 id="password-support-title" className="text-lg font-bold tracking-tight text-white">
                Password &amp; Credential Support
              </h2>
              <p className="text-xs text-orange-100">
                Official student credential recovery &amp; administration assistance
              </p>
            </div>
          </div>

          {/* Body */}
          <div className="p-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                AUTHENTICATION STEPS
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
                <span className="text-slate-600">Step 1 · Credential Verification</span>
                <strong className="font-semibold text-slate-900">
                  Try 01 January 2007, then your official DOB
                </strong>
              </div>

              <div className="rounded-lg border border-amber-300 bg-amber-50/90 px-4 py-2 text-center text-[13px] font-semibold text-amber-800">
                If Step 1 fails, proceed to Step 2
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
                <span className="text-slate-600">Step 2 · Administrator Contact</span>
                <strong className="font-semibold text-slate-900">+91 8897402707</strong>
              </div>

              <div className="space-y-2">
                <p className="text-[13px] font-medium text-slate-600">Support Message Template</p>
                <pre className="whitespace-pre-wrap rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-4 font-mono text-[12px] leading-relaxed text-slate-700">
                  {SUPPORT_TEMPLATE}
                </pre>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                <Phone size={15} />
                <span>Message Administrator</span>
                <ExternalLink size={14} className="opacity-80" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
}
