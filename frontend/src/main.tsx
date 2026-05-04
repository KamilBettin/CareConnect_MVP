import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";

// Load Bootstrap styles first
import "bootstrap/dist/css/bootstrap.min.css";

// Load third-party styles next
import "animate.css";
import "react-toastify/dist/ReactToastify.css";

// Load your global styles after Bootstrap
import "./index.css";

// Load caregiver-specific theme last to ensure it overrides Bootstrap
import "./caregiver-theme.css";

// Load Bootstrap JS (optional, for modals/popovers)
import "bootstrap/dist/js/bootstrap.bundle.min.js";

// Optional: Bootstrap icons (uncomment if installed)
// import "bootstrap-icons/font/bootstrap-icons.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
