import { useEffect, useState } from "react";
import { completeSmartHandshake, logout } from "../utils/fhirWrapper";
import PatientSummary from "./PatientSummary";
import type { fhirclient } from "fhirclient/lib/types";

/**
 * Dashboard Component — Main Application View
 *
 * This component is rendered on the "/" route. When the IdP redirects back
 * here after successful authentication, the URL contains an authorization
 * code. On mount, we call FHIR.oauth2.ready() which:
 *
 *   1. Reads the authorization code from the current URL
 *   2. Exchanges it for an access token (POST to the token endpoint)
 *   3. Returns a fully authenticated FHIR Client instance
 *
 * We then use the client to read:
 *   - client.patient.read()  →  The Patient resource in context
 *   - client.user.read()     →  The logged-in Practitioner resource
 */
function Dashboard() {
  const [patient, setPatient] = useState<fhirclient.FHIR.Patient | null>(null);
  const [practitioner, setPractitioner] =
    useState<fhirclient.FHIR.Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    completeSmartHandshake()
      .then(async (client) => {
        // Fetch the patient currently in context (selected during the EHR launch)
        try {
          const patientResource = await client.patient.read();
          setPatient(patientResource as fhirclient.FHIR.Patient);
        } catch {
          console.warn("No patient in context — standalone launch without patient scope.");
        }

        // Fetch the logged-in user (the Practitioner who launched the app)
        try {
          const userResource = await client.user.read();
          setPractitioner(userResource);
        } catch {
          // user.read() may fail if the fhirUser claim is not present;
          // we degrade gracefully and simply omit the practitioner greeting.
          console.warn("Could not fetch practitioner — fhirUser scope may be missing.");
        }
      })
      .catch((err) => {
        console.warn("No active SMART session, redirecting to /launch:", err.message);
        // No valid session → kick off the OAuth2 flow
        window.location.href = "/launch";
      })
      .finally(() => setLoading(false));
  }, []);

  // ── Loading State ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="text-lg font-medium text-gray-600">
            Completing secure handshake…
          </p>
          <p className="mt-1 text-sm text-gray-400">
            Exchanging authorization code for access token
          </p>
        </div>
      </div>
    );
  }

  // ── Error State ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-red-50 to-red-100 p-8">
        <div className="max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-red-100">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <svg
              className="h-6 w-6 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-red-800">
            Authentication Error
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  // ── Authenticated State ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Top navigation bar */}
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600">
              <span className="text-lg font-bold text-white">O</span>
            </div>
            <span className="text-lg font-semibold tracking-tight text-gray-800">
              OpenFMR <span className="font-normal text-gray-400">Clinical</span>
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-gray-500">
            {practitioner && (
              <>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0"
                    />
                  </svg>
                </div>
                <span className="font-medium text-gray-700">
                  {getPractitionerName(practitioner)}
                </span>
              </>
            )}
            <button
              onClick={logout}
              className="ml-2 flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-500 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              title="Sign out"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                />
              </svg>
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main content area */}
      <main className="mx-auto max-w-7xl px-6 py-10">
        {patient ? (
          <PatientSummary
            patient={patient}
            practitionerName={
              practitioner ? getPractitionerName(practitioner) : undefined
            }
          />
        ) : (
          <p className="text-center text-gray-500">
            No patient in context. Please launch from an EHR with a patient
            selected.
          </p>
        )}
      </main>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract a human-readable name from a Practitioner resource.
 * Falls back through the HumanName array looking for an "official" name.
 */
function getPractitionerName(resource: fhirclient.FHIR.Resource): string {
  const names = (resource as Record<string, unknown>)?.name as
    | Array<{ use?: string; given?: string[]; family?: string; text?: string }>
    | undefined;

  if (!names || names.length === 0) return "Clinician";

  // Prefer the official name, fall back to the first entry
  const official = names.find((n) => n.use === "official") ?? names[0];

  if (official.text) return official.text;

  const given = official.given?.join(" ") ?? "";
  const family = official.family ?? "";
  return `${given} ${family}`.trim() || "Clinician";
}

export default Dashboard;
