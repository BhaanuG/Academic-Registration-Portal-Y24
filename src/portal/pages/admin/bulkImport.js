import { request } from "../../services/request.js";
import { fields, setValueByPath } from "./adminConfig.js";
import { columnName } from "./bulkExport.js";

export const bulkImports = ["Students", "Faculty", "Courses", "Buckets"];

const CHUNK = 100;

/** CSV text -> rows of cells. Handles quotes, line breaks inside cells, and , ; or tab separators. */
export function parseCsv(source) {
  const text = source.replace(/^﻿/, "");
  const firstLine = text.split(/\r?\n/, 1)[0];
  const separator = [",", ";", "\t"].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const row = rows.at(-1);
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (text[i + 1] === '"') row[row.length - 1] += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === separator) row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  if (quoted) throw new Error("The file has an unclosed quote and cannot be read.");
  return rows;
}

// Excel rewrites 2006-01-31 in the computer's own format when it saves a CSV.
function isoDate(value) {
  const match = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return match ? `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}` : value;
}

/** Rows -> records holding only the cells that were filled in, so blanks and missing columns change nothing. */
export function toRecords(active, rows) {
  const columns = new Map(fields[active].map((field) => [columnName(field).toLowerCase(), field]));
  const header = rows[0].map((name) => columns.get(name.trim().toLowerCase()));
  const idField = fields[active].find(([path]) => ["username", "employeeId", "courseCode", "code"].includes(path));
  if (!header.includes(idField)) {
    throw new Error(`This does not look like a ${active} file: there is no "${columnName(idField)}" column. Export ${active} to get the right layout.`);
  }
  const unknown = rows[0].filter((name, i) => name.trim() && !header[i]);
  if (unknown.length) throw new Error(`Unknown columns: ${unknown.join(", ")}. Remove or rename them to match the ${active} export.`);

  const records = [];
  rows.slice(1).forEach((cells, index) => {
    if (cells.every((cell) => !cell.trim())) return;
    const row = index + 2;
    if (cells.length > header.length) throw new Error(`Row ${row} has more cells than the header.`);
    const record = {};
    cells.forEach((cell, i) => {
      const value = cell.trim().replace(/^'(?=[=@+-])/, "");
      if (!value) return;
      const [path, , type] = header[i] || [];
      if (!path) throw new Error(`Row ${row} has a value in a column without a name.`);
      let parsed = value;
      if (type === "checkbox") {
        if (!/^(yes|no|true|false)$/i.test(value)) throw new Error(`Row ${row}: "${columnName(header[i])}" must be Yes or No.`);
        parsed = /^(yes|true)$/i.test(value);
      } else if (type === "multiselect") parsed = value.toUpperCase().split(/[\s,;/]+/).filter(Boolean);
      else if (type === "date") parsed = isoDate(value);
      setValueByPath(record, path, parsed);
    });
    records.push({ row, record });
  });
  if (!records.length) throw new Error("The file has no rows to import.");
  return records;
}

/**
 * Checks the whole file first; `confirm` gets what would happen and decides.
 * Returns { message } or, when rows are wrong and nothing was saved, { message, problems }.
 */
export async function importFile(active, file, { replace, confirm, onProgress }) {
  const text = await file.text();
  if (text.startsWith("PK") || text.includes("\uFFFD")) {
    throw new Error('This is not a CSV UTF-8 file. In Excel, use Save As and choose "CSV UTF-8 (Comma delimited)", then import that file.');
  }
  const records = toRecords(active, parseCsv(text));
  const send = (body) => request(active.toLowerCase(), { method: "PATCH", body });

  const plan = await send({ records, replace, dryRun: true });
  if (plan.problems.length) {
    return { message: `${file.name}: nothing was imported. ${plan.problems.length} ${plan.problems.length === 1 ? "row needs" : "rows need"} fixing.`, problems: plan.problems };
  }
  if (!plan.created && !plan.updated && !plan.removed) return { message: `${active}: nothing to import, all ${plan.unchanged} rows already match.` };
  if (!confirm(plan)) return { message: "Import cancelled. Nothing was changed." };

  const log = { id: crypto.randomUUID(), file: file.name.slice(-200), total: records.length };
  const keep = [];
  for (let done = 0; done < records.length; done += CHUNK) {
    onProgress(`Importing ${Math.min(done + CHUNK, records.length)} of ${records.length}…`);
    try {
      keep.push(...(await send({ records: records.slice(done, done + CHUNK), log })).ids);
    } catch (err) {
      throw new Error(`Stopped after ${done} of ${records.length} rows: ${err.message} It is safe to import the same file again.`);
    }
  }
  if (plan.removed) await send({ keep, expected: plan.removed, log });
  return {
    message: `${active} imported from ${file.name}: ${plan.created} added, ${plan.updated} changed, ${plan.unchanged} unchanged${plan.removed ? `, ${plan.removed} deleted` : ""}.`,
  };
}
