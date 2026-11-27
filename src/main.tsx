import React from "react"
import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import "./index.css"
import App from "./App"
import { PrivacyModeProvider } from "@/components/providers/PrivacyModeProvider"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <PrivacyModeProvider>
        <App />
      </PrivacyModeProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
