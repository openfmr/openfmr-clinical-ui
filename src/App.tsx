import { Routes, Route } from "react-router-dom";
import Launch from "./components/Launch";
import Dashboard from "./components/Dashboard";

/**
 * App — Root Component & Route Definitions
 *
 * Two routes power the SMART on FHIR OAuth2 flow:
 *
 *  1. /launch  → The EHR (or Keycloak) redirects the user here to kick off
 *                the OAuth2 authorization code flow. The <Launch /> component
 *                immediately calls FHIR.oauth2.authorize().
 *
 *  2. /        → After the IdP grants an authorization code and the browser
 *                is redirected back here, the <Dashboard /> component calls
 *                FHIR.oauth2.ready() to exchange the code for tokens and
 *                obtain an authenticated FHIR client.
 */
function App() {
  return (
    <Routes>
      <Route path="/launch" element={<Launch />} />
      <Route path="/" element={<Dashboard />} />
    </Routes>
  );
}

export default App;
