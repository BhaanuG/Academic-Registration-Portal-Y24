import { KeyRound, Pencil, Plus, Trash2 } from "lucide-react";

export default function AdminsPage({ records, ownId, loading, status, onAdd, onEdit, onDelete, onResetPassword }) {
  return (
    <section className="admin-records-container">
      <div className="admin-records-header">
        <div>
          <span className="kicker">Access &amp; Security Controls</span>
          <h1 className="admin-page-title">Admin Accounts</h1>
          <p className="admin-page-desc">
            Every admin can see and change all records, including other admin accounts. A new admin gets a password that is shown once here.
          </p>
        </div>
        <button type="button" className="primary-btn" onClick={onAdd}>
          <Plus size={16} />
          <span>Add Admin Account</span>
        </button>
      </div>

      {status && <div className="admin-status-toast" role="status"><span>{status}</span></div>}

      <div className="admin-table-container">
        <table className="admin-data-table !min-w-[560px]">
          <thead>
            <tr>
              <th>Name</th>
              <th>Admin ID</th>
              <th>Email</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => {
              const isSelf = record.id === ownId;
              return (
                <tr key={record.id} className="admin-table-row">
                  <td className="!px-5 !py-3"><strong className="student-primary-name">{record.name}{isSelf && " (you)"}</strong></td>
                  <td className="!px-5 !py-3">{record.username}</td>
                  <td className="!px-5 !py-3">{record.email || "—"}</td>
                  <td className="text-right !px-5 !py-3">
                    <div className="admin-actions-cell">
                      <button type="button" aria-label={`Edit ${record.username}`} title="Edit" className="admin-action-icon-btn" onClick={() => onEdit(record)}>
                        <Pencil size={15} />
                      </button>
                      {!isSelf && (
                        <>
                          <button type="button" aria-label={`Reset password of ${record.username}`} title="Reset Password" className="admin-action-icon-btn" onClick={() => onResetPassword(record)}>
                            <KeyRound size={15} />
                          </button>
                          <button type="button" aria-label={`Delete ${record.username}`} title="Delete" className="admin-action-icon-btn danger" onClick={() => onDelete(record)}>
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {loading && !records.length && (
              <tr><td colSpan="4" className="admin-table-empty">Loading admin accounts…</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
