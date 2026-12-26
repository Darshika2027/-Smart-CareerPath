
import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import RecommendedInternships from "./pages/RecommendedInternships";
import Login from "./pages/Login";
import { supabase } from "./lib/supabase";

import "./App.css";

function RecommendationsLayout() {
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-content">
        <Topbar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
        />

        <main className="page-content">
          <RecommendedInternships searchTerm={searchTerm} />
        </main>
      </div>
    </div>
  );
}

function ProtectedRoute() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return <p>Checking login...</p>;
  }

  return session ? (
    <RecommendationsLayout />
  ) : (
    <Navigate to="/login" replace />
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/recommendations"
        element={<ProtectedRoute />}
      />

      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
