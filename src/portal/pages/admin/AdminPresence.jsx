const ONLINE_MS = 150_000; // open pages report in every minute

function lastSeen(value) {
  if (!value) return "Not seen yet";
  if (Date.now() - new Date(value) < ONLINE_MS) return "Online now";
  return `Last active ${new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`;
}

export default function AdminPresence({ admins, ownId }) {
  return (
    <section className="admin-panel mt-5">
      <div className="admin-panel-heading">
        <div>
          <span className="kicker">Access &amp; Security Controls</span>
          <h2>Admins</h2>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {admins.map((admin) => {
          const seen = lastSeen(admin.lastActiveAt);
          return (
            <li key={admin.id} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${seen === "Online now" ? "bg-emerald-500" : "bg-slate-300"}`} />
              <span className="min-w-0">
                <strong className="block truncate text-slate-900">{admin.name}{admin.id === ownId && " (you)"}</strong>
                <span className="block text-slate-500">{admin.username} · {seen}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
