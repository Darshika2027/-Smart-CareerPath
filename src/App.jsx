import React, { useEffect, useState } from "react";
import InternshipManagement from "./features/internships/InternshipManagement";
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

  if (currentRoute === "#register") {
    return (
      <Registration
        onBackToLogin={() => {
          window.location.hash = "";
        }}
      />
    );
  }

  return <InternshipManagement />;
}
