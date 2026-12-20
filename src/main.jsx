
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import CareerGoalPreview from "./CareerGoalPreview.jsx";

const Page =
  window.location.pathname === "/career-goal"
    ? CareerGoalPreview
    : App;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Page />
    </BrowserRouter>
  </StrictMode>
);
