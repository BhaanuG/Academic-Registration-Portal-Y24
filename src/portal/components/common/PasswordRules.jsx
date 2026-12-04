import { passwordRules } from "../../utils/validation";

/** Shows which strength rules a new password meets while it is typed. */
export default function PasswordRules({ password }) {
  return (
    <ul className="grid gap-1 text-xs sm:grid-cols-2" aria-label="Password rules">
      {passwordRules.map(([label, test]) => {
        const met = test(password);
        return (
          <li key={label} className={met ? "font-semibold text-emerald-700" : "text-slate-500"}>
            {met ? "✓" : "○"} {label}
          </li>
        );
      })}
    </ul>
  );
}
