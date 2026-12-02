import { Link } from "react-router";

export default function PortalFooter({ returnTo }) {
  return (
    <footer className="portal-footer">
      <span>Koneru Lakshmaiah Education Foundation</span>
      <Link
        to="/KLEF/3-2/Developer/G-Bhaanu-Sai.php"
        state={{ from: returnTo || "/KLEF/3-2/GBS.php" }}
        className="footer-developer-highlight"
        title="View Developer Profile"
      >
        Designed &amp; Developed by GBS
      </Link>
      <span>Academic Registration Portal · CSE-2</span>
    </footer>
  );
}
