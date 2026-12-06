import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Navigate, Route, Routes, useNavigate, useParams, useLocation } from "react-router";
import PortalShell from "../components/layout/PortalShell";
import { useAuth } from "../hooks/useAuth";
import AcademicOverview from "../pages/AcademicOverview";
import ClusterSelection from "../pages/ClusterSelection";
import Developer from "../pages/Developer";
import FacultyDirectory from "../pages/FacultyDirectory";
import FacultyPreferences from "../pages/FacultyPreferences";
import Login from "../pages/Login";
import MyPreferences from "../pages/MyPreferences";
import MyProfile from "../pages/MyProfile";
import SubjectSelection from "../pages/SubjectSelection";
import Admin from "../pages/Admin";
import { getRegistration, getSaveError, subscribeToSaveError, updateRegistration } from "../services/registrationService";
import { findStudentById } from "../services/studentData";
import { HOME, portalPath, segmentPages, toTitleCase } from "../utils/routes";
import RegistrationGuidelinesModal from "../components/common/RegistrationGuidelinesModal";

function PortalRoute({ forcedPage }) {
  const navigate = useNavigate();
  const { studentId = "", studentName = "Student", pageName = "", bucketId = "" } = useParams();
  const page = forcedPage || segmentPages[pageName] || "overview";
  const { studentId: authenticatedStudent, signOut, showGuidelines, dismissGuidelines } = useAuth();
  const studentRecord = useMemo(() => findStudentById(studentId), [studentId]);
  const currentStudentName = toTitleCase(studentRecord?.name || studentName || "Student");
  const [selections, setSelections] = useState(() => getRegistration(studentId).selections);
  const [preferences, setPreferences] = useState(() => getRegistration(studentId).preferences);
  const saveError = useSyncExternalStore(subscribeToSaveError, getSaveError);
  // Fixed by the student's specialization; not something they can change.
  const cluster = studentRecord?.cluster || "Cluster 2";

  useEffect(() => {
    updateRegistration(studentId, { selections, preferences, lastRoute: window.location.pathname });
  }, [studentId, selections, preferences, page]);

  const setPage = (nextPage) => navigate(portalPath(studentId, currentStudentName, nextPage));

  const content = useMemo(() => {
    if (page === "overview") return <AcademicOverview studentId={studentId} />;
    if (page === "cluster")
      return (
        <ClusterSelection
          studentId={studentId}
          cluster={cluster}
          goTo={setPage}
        />
      );
    if (page === "subjects")
      return (
        <SubjectSelection
          studentId={studentId}
          studentName={currentStudentName}
          initialBucketId={bucketId}
          selections={selections}
          setSelections={setSelections}
          goTo={setPage}
        />
      );
    if (page === "preferences")
      return (
        <FacultyPreferences
          studentId={studentId}
          studentName={currentStudentName}
          initialBucketId={bucketId}
          selections={selections}
          prefs={preferences}
          setPrefs={setPreferences}
          cluster={cluster}
        />
      );
    if (page === "directory")
      return (
        <FacultyDirectory
          studentId={studentId}
          cluster={cluster}
          selections={selections}
        />
      );
    if (page === "my-preference")
      return (
        <MyPreferences
          selections={selections}
          prefs={preferences}
          cluster={cluster}
          onResetAll={() => {
            setSelections({});
            setPreferences({});
          }}
        />
      );
    return <MyProfile studentId={studentId} />;
  }, [cluster, page, preferences, selections, studentId]);

  if (authenticatedStudent !== studentId) return <Navigate to={HOME} replace />;

  return (
    <>
      <PortalShell
        page={page}
        setPage={setPage}
        studentId={studentId}
        onLogout={signOut}
      >
        {saveError && (
          <div className="admin-feedback-banner feedback-error mb-4" role="alert">
            <div className="admin-feedback-body">
              <strong>{saveError}</strong>
            </div>
          </div>
        )}
        {content}
      </PortalShell>
      {showGuidelines && (
        <RegistrationGuidelinesModal
          specialization={studentRecord?.specialization}
          onProceed={dismissGuidelines}
        />
      )}
    </>
  );
}

function WithoutPrefix() {
  const { pathname } = useLocation();
  return <Navigate to={pathname.replace(/^\/KLEF/i, "")} replace />;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

export function PortalRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path={HOME} element={<Login />} />
        <Route path="/3-2/Developer/G-Bhaanu-Sai.php" element={<Developer />} />
        <Route path="/3-2/Admin/G-Bhaanu-Sai/:pageName?" element={<Admin />} />
        <Route path="/3-2/:studentId/:studentName/Student/:pageName" element={<PortalRoute />} />
        <Route
          path="/3-2/:studentId/:studentName/Student/Subject-Selection/:bucketId/:bucketSlug"
          element={<PortalRoute forcedPage="subjects" />}
        />
        <Route
          path="/3-2/:studentId/:studentName/Student/Faculty-Preferences/:bucketId/:bucketSlug/:courseName/:courseCodeSlug"
          element={<PortalRoute forcedPage="preferences" />}
        />
        {/* Addresses used to start with /KLEF: bookmarks and saved pages still work. */}
        <Route path="/KLEF/*" element={<WithoutPrefix />} />
        <Route path="*" element={<Navigate to={HOME} replace />} />
      </Routes>
    </>
  );
}
