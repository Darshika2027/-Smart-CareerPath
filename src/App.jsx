import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import RecommendedInternships from "./pages/RecommendedInternships";

import "./App.css";

function App() {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-content">
        <Topbar />

        <main className="page-content">
          <RecommendedInternships />
        </main>
      </div>
    </div>
  );
}

export default App;