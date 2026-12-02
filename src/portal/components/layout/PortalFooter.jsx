import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { clearInMemoryStore } from "../../services/api";
import OverlayPortal from "../common/OverlayPortal";

export default function PortalFooter({ returnTo }) {
  const { studentId, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const isAdminRoute = location.pathname.startsWith("/KLEF/3-2/Admin/");
  const isLoggedIn = Boolean(studentId) || isAdminRoute;

  const handlePortalClick = () => {
    if (isLoggedIn) {
      setShowLogoutConfirm(true);
    } else {
      navigate("/KLEF/3-2/GBS.php");
    }
  };

  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    if (studentId) {
      signOut();
    }
    if (isAdminRoute) {
      clearInMemoryStore();
    }
    navigate("/KLEF/3-2/GBS.php");
  };

  return (
    <>
      <footer className="portal-footer">
        <a
          href="https://www.kluniversity.in"
          target="_blank"
          rel="noreferrer"
          title="Visit KL University Official Website"
        >
          Koneru Lakshmaiah Education Foundation
        </a>
        <Link
          to="/KLEF/3-2/Developer/G-Bhaanu-Sai.php"
          state={{ from: returnTo || "/KLEF/3-2/GBS.php" }}
          className="footer-developer-highlight"
          title="View Developer Profile"
        >
          Designed &amp; Developed by GBS
        </Link>
        <span style={{ justifySelf: "end" }}>
          <button
            type="button"
            onClick={handlePortalClick}
            style={{
              background: "transparent",
              border: 0,
              padding: 0,
              color: "inherit",
              font: "inherit",
              cursor: "pointer",
            }}
            title={isLoggedIn ? "Return to Sign In (Log Out)" : "Go to Sign In"}
          >
            Academic Registration Portal · CSE-2
          </button>
        </span>
      </footer>

      {showLogoutConfirm && (
        <OverlayPortal>
          <div
            className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="footer-logout-title"
          >
            <div className="w-full max-w-[420px] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
              <div className="flex items-center gap-3 bg-amber-600 px-5 py-3.5 text-white">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <LogOut size={18} className="text-white" />
                </div>
                <h2 id="footer-logout-title" className="text-base font-bold text-white">
                  Confirm Sign Out
                </h2>
              </div>
              <div className="p-5">
                <p className="text-sm text-slate-700 leading-relaxed">
                  Are you sure you want to log out and return to the sign-in page?
                </p>
                <div className="mt-5 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirm(false)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmLogout}
                    className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 cursor-pointer"
                  >
                    Log out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </>
  );
}
