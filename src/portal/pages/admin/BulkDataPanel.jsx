import { useEffect, useState } from "react";
import { AlertCircle, Download, Upload } from "lucide-react";
import { useAutoClear } from "../../hooks/useAutoClear";
import { request } from "../../services/request";
import { bulkExports, downloadExport } from "./bulkExport";
import { bulkImports, importFile } from "./bulkImport";

function confirmImport(active, { created, updated, unchanged, newNumbers, removed, removedSample }) {
  const lines = [`${active}: ${created} will be added, ${updated} will be overwritten, ${unchanged} stay the same.`];
  if (newNumbers) lines.push(`${newNumbers} students get a new mobile number. It becomes their password too, unless they chose their own.`);
  if (!removed) return window.confirm([...lines, "This changes the live portal. Continue?"].join("\n\n"));
  lines.push(
    `${removed} not in the file will be DELETED${active === "Students" ? ", with their registrations" : ""}: ${removedSample.join(", ")}${removed > removedSample.length ? "…" : ""}`,
    "This cannot be undone. Type REPLACE to continue.",
  );
  return window.prompt(lines.join("\n\n"))?.trim().toUpperCase() === "REPLACE";
}

const importedAt = (value) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function BulkDataPanel({ onImported }) {
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState(false);
  const [result, setResult] = useState(null); // { message, problems?, failed? }
  const [history, setHistory] = useState([]);
  // Progress stays while working, and the list of wrong rows stays so it can be worked through.
  useAutoClear(busy || result?.problems ? null : result, () => setResult(null));

  const loadHistory = () => request("imports").then(({ docs }) => setHistory(docs), () => {});
  useEffect(() => {
    loadHistory();
  }, []);

  const run = async (task) => {
    setBusy(true);
    setResult({ message: "Working…" });
    try {
      setResult(await task());
    } catch (err) {
      setResult({ message: err.message, failed: true });
    } finally {
      setBusy(false);
    }
  };

  const importInto = (active, file) =>
    run(async () => {
      try {
        return await importFile(active, file, {
          replace,
          confirm: (plan) => confirmImport(active, plan),
          onProgress: (message) => setResult({ message }),
        });
      } finally {
        setReplace(false); // deleting must be chosen again for every file
        await Promise.all([onImported(), loadHistory()]);
      }
    });

  const isError = result?.failed || result?.problems;

  return (
    <section className="admin-panel mt-5">
      <div className="admin-panel-heading">
        <div>
          <span className="kicker">Administration Tasks</span>
          <h2>Bulk Export &amp; Import</h2>
        </div>
      </div>

      {result && (
        <div
          role={isError ? "alert" : "status"}
          className={`bulk-result mb-4 rounded-lg border px-4 py-3 text-sm ${isError ? "border-red-300 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-slate-800"}`}
        >
          <p className="flex items-center gap-2 font-semibold">
            {isError && <AlertCircle size={16} className="shrink-0" />}
            <span>{result.message}</span>
          </p>
          {result.problems && (
            <div className="mt-3 max-h-72 overflow-auto rounded border border-red-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-red-100">
                  <tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">ID</th><th className="px-3 py-2">What is wrong</th></tr>
                </thead>
                <tbody>
                  {result.problems.map((problem, i) => (
                    <tr key={i} className="border-t border-red-100">
                      <td className="px-3 py-2">{problem.row}</td>
                      <td className="px-3 py-2">{problem.id || "—"}</td>
                      <td className="px-3 py-2">{problem.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <p className="mb-3 text-sm text-slate-600">Export as CSV files that open in Excel.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {bulkExports.map(([key, title, description]) => (
          <button
            key={key}
            type="button"
            className="admin-action-btn"
            disabled={busy}
            onClick={() => run(async () => ({ message: `${title}: ${await downloadExport(key)} rows downloaded.` }))}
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
        Import a CSV with the same columns as the export. A record whose ID is already in the portal is overwritten, never
        duplicated; blank cells keep the current value. You see what will change before anything is saved. A student’s
        password is their mobile number and follows it when it changes, unless they chose their own. Write dates as
        YYYY-MM-DD or DD/MM/YYYY.
      </p>
      <label className="mb-3 flex items-start gap-2 text-sm text-slate-800">
        <input type="checkbox" className="mt-1" checked={replace} disabled={busy} onChange={(event) => setReplace(event.target.checked)} />
        <span><strong>Replace the whole list:</strong> also delete everything that is not in the file</span>
      </label>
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

      <h3 className="mb-3 mt-6 text-sm font-bold text-slate-800">Import History</h3>
      <div className="max-h-80 overflow-auto rounded-lg border border-slate-200 bg-white">
        <table className="import-history w-full min-w-[640px] text-left text-sm">
          <thead className="sticky top-0 bg-slate-100 text-slate-700">
            <tr>{["Imported by", "Time", "List", "File", "Result"].map((name) => <th key={name} className="px-3 py-2">{name}</th>)}</tr>
          </thead>
          <tbody>
            {history.map((entry) => (
              <tr key={entry._id} className="border-t border-slate-100">
                <td className="px-3 py-2"><strong>{entry.adminName}</strong><br /><span className="text-slate-500">{entry.adminId}</span></td>
                <td className="px-3 py-2">{importedAt(entry.at)}</td>
                <td className="px-3 py-2 capitalize">{entry.resource}</td>
                <td className="px-3 py-2 break-all">{entry.file}</td>
                <td className="px-3 py-2">
                  {entry.created} added, {entry.updated} changed{entry.removed ? `, ${entry.removed} deleted` : ""}
                  {entry.rows < entry.total && <strong className="text-red-700"> (stopped after {entry.rows} of {entry.total} rows)</strong>}
                </td>
              </tr>
            ))}
            {!history.length && <tr><td colSpan={5} className="px-3 py-4 text-slate-500">No imports yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
