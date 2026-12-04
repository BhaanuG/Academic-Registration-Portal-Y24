import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { bulkExports, downloadExport } from "./bulkExport";
import { bulkImports, importFile } from "./bulkImport";

export default function BulkDataPanel({ onImported }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const run = async (task) => {
    setBusy(true);
    setStatus("Working…");
    try {
      setStatus(await task());
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  };

  const importInto = (active, file) =>
    run(async () => {
      try {
        return await importFile(
          active,
          file,
          ({ created, updated, unchanged }) =>
            window.confirm(`${active}: ${created} will be added, ${updated} will be changed, ${unchanged} stay the same.\n\nThis changes the live portal. Continue?`),
          setStatus,
        );
      } finally {
        await onImported();
      }
    });

  return (
    <section className="admin-panel mt-5">
      <div className="admin-panel-heading">
        <div>
          <span className="kicker">Administration Tasks</span>
          <h2>Bulk Export &amp; Import</h2>
        </div>
      </div>
      {status && <p className="mb-4 whitespace-pre-line rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-slate-800" role="status">{status}</p>}

      <p className="mb-3 text-sm text-slate-600">Export as CSV files that open in Excel.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {bulkExports.map(([key, title, description]) => (
          <button
            key={key}
            type="button"
            className="admin-action-btn"
            disabled={busy}
            onClick={() => run(async () => `${title}: ${await downloadExport(key)} rows downloaded.`)}
          >
            <div className="action-icon-wrap bg-blue-50 text-blue-600"><Download size={18} /></div>
            <div className="action-info">
              <strong>Export {title}</strong>
              <span>{description}</span>
            </div>
          </button>
        ))}
      </div>

      <p className="mb-3 mt-6 text-sm text-slate-600">
        Import a CSV with the same columns as the export. You see what will change before anything is saved.
        Blank cells are left as they are, and nothing is deleted. New students sign in with their mobile number;
        existing passwords do not change. Write dates as YYYY-MM-DD or DD/MM/YYYY.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {bulkImports.map((active) => (
          <label key={active} className={`admin-action-btn focus-within:ring-2 focus-within:ring-amber-500 ${busy ? "pointer-events-none opacity-60" : "cursor-pointer"}`}>
            <div className="action-icon-wrap bg-emerald-50 text-emerald-600"><Upload size={18} /></div>
            <div className="action-info"><strong>Import {active}</strong></div>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const [file] = event.target.files;
                event.target.value = ""; // the same file can be picked again after fixing it
                if (file) importInto(active, file);
              }}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
