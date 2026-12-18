import React, { useEffect, useState } from "react";
import InternshipManagement from "./features/internships/InternshipManagement";
import AdminInternshipsPage from "./features/internships/AdminInternshipsPage";
import Registration from "./Registration";

export default function App() {
  const [currentRoute, setCurrentRoute] = useState(
    window.location.hash
  );

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentRoute(window.location.hash);
    };

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  // Registration route
  if (currentRoute === "#register") {
    return (
      <Registration
        onBackToLogin={() => {
          window.location.hash = "";
        }}
      />
    );
  }

  // SCP-15 administrator preview route
  if (currentRoute === "#admin-preview") {
    return <AdminInternshipsPage />;
  }

  // Preserve existing default page
  return <InternshipManagement />;
}
