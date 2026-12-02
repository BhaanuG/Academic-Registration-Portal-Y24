import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate, useParams, useLocation } from "react-router";
import PortalShell from "../components/layout/PortalShell";
import { useAuth } from "../hooks/useAuth";
import { useSubjects } from "../hooks/useSubjects";
import AcademicOverview from "../pages/AcademicOverview";
import ClusterSelection from "../pages/ClusterSelection";
import Developer from "../pages/Developer";
import FacultyDirectory from "../pages/FacultyDirectory";
import FacultyPreferences from "../pages/FacultyPreferences";
import Login from "../pages/Login";
import MyPreferences from "../pages/MyPreferences";
import MyProfile from "../pages/MyProfile";
import ResetPassword from "../pages/ResetPassword";
import SubjectSelection from "../pages/SubjectSelection";
import Admin from "../pages/Admin";
import { loadPreferences, savePreferences } from "../services/preferenceService";
import { buckets, faculty, initialSelections } from "../services/academicData";
import { getStudentCluster, saveLastRoute, saveStudentCluster, saveStudentSessionSnapshot } from "../services/studentService";
import { findStudentById } from "../services/studentData";
import { portalPath, segmentPages, toTitleCase } from "../utils/routes";
import RegistrationGuidelinesModal from "../components/common/RegistrationGuidelinesModal";

function PortalRoute() {
  const navigate = useNavigate();
  const { studentId = "", studentName = "Student", pageName = "" } = useParams();
  const page = segmentPages[pageName] || "overview";
  const { studentId: authenticatedStudent, signOut, showGuidelines, dismissGuidelines } = useAuth();
  const studentRecord = useMemo(() => findStudentById(studentId), [studentId]);
  const currentStudentName = toTitleCase(studentRecord?.name || studentName || "Student");
  const { selections, setSelections } = useSubjects(studentId);
  const [preferences, setPreferences] = useState(() => loadPreferences(studentId));
  const [cluster, setCluster] = useState(() => getStudentCluster(studentId) || studentRecord?.cluster || "Cluster 2");
  const [dataVersion, setDataVersion] = useState(0);

  // Pure frontend state synchronization using development data
  useEffect(() => {
    setPreferences(loadPreferences(studentId));
    setCluster(getStudentCluster(studentId) || studentRecord?.cluster || "Cluster 2");
  }, [studentId, studentRecord]);

  useEffect(() => {
    savePreferences(studentId, preferences);
    if (authenticatedStudent === studentId) {
      saveStudentSessionSnapshot(studentId, {
        cluster,
        selections,
        preferences,
        pathname: window.location.pathname,
      });
    }
  }, [preferences, studentId, cluster, selections, authenticatedStudent]);

  useEffect(() => {
    if (authenticatedStudent === studentId) {
      saveLastRoute(window.location.pathname, studentId);
      saveStudentSessionSnapshot(studentId, {
        cluster,
        selections,
        preferences,
        pathname: window.location.pathname,
      });
    }
  }, [authenticatedStudent, page, studentId, cluster, selections, preferences]);

  // Real-time live auto-saving loop every second
  useEffect(() => {
    if (authenticatedStudent !== studentId) return;
    const interval = setInterval(() => {
      saveStudentSessionSnapshot(studentId, {
        cluster,
        selections,
        preferences,
        pathname: window.location.pathname,
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [authenticatedStudent, studentId, cluster, selections, preferences]);

  const setPage = (nextPage) => navigate(portalPath(studentId, currentStudentName, nextPage));

  const content = useMemo(() => {
    if (page === "overview") return <AcademicOverview studentId={studentId} />;
    if (page === "cluster")
      return (
        <ClusterSelection
          studentId={studentId}
          cluster={cluster}
          setCluster={(nextCluster) => {
            setCluster(nextCluster);
            saveStudentCluster(studentId, nextCluster);
          }}
          goTo={setPage}
        />
      );
    if (page === "subjects")
      return (
        <SubjectSelection selections={selections} setSelections={setSelections} goTo={setPage} />
      );
    if (page === "preferences")
      return (
        <FacultyPreferences
          studentId={studentId}
          selections={selections}
          prefs={preferences}
          setPrefs={setPreferences}
          cluster={cluster || "Cluster 2"}
        />
      );
    if (page === "directory")
      return (
        <FacultyDirectory
          studentId={studentId}
          cluster={cluster || "Cluster 2"}
          selections={selections}
        />
      );
    if (page === "my-preference")
      return (
        <MyPreferences
          selections={selections}
          prefs={preferences}
          cluster={cluster || "Cluster 2"}
          onResetAll={() => {
            setSelections({});
            setPreferences({});
          }}
        />
      );
    return <MyProfile studentId={studentId} />;
  }, [cluster, dataVersion, page, preferences, selections, studentId]);

  if (authenticatedStudent !== studentId) return <Navigate to="/KLEF/3-2/GBS.php" replace />;

  return (
    <>
      <PortalShell
        page={page}
        setPage={setPage}
        studentId={studentId}
        onLogout={() => {
          signOut();
          navigate("/KLEF/3-2/GBS.php");
        }}
      >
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
        <Route path="/KLEF/3-2/GBS.php" element={<Login />} />
        <Route path="/KLEF/3-2/GBS/Auth/Reset-Password-Steps.php" element={<ResetPassword />} />
        <Route path="/KLEF/3-2/Developer/G-Bhaanu-Sai.php" element={<Developer />} />
        <Route path="/KLEF/3-2/Admin/G-Bhaanu-Sai/:pageName?" element={<Admin />} />
        <Route path="/KLEF/3-2/:studentId/:studentName/:pageName" element={<PortalRoute />} />
        <Route path="*" element={<Navigate to="/KLEF/3-2/GBS.php" replace />} />
      </Routes>
    </>
  );
}
