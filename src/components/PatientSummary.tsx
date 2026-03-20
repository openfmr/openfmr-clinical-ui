import type { fhirclient } from "fhirclient/lib/types";

interface PatientSummaryProps {
  /** The FHIR Patient resource in context */
  patient: fhirclient.FHIR.Patient;
  /** Display name of the logged-in Practitioner (optional) */
  practitionerName?: string;
}

/**
 * PatientSummary — Clinical Summary Card
 *
 * Displays key demographic information for the patient in context:
 *  - Full name
 *  - Gender
 *  - Date of birth
 *  - National ID (extracted from the FHIR identifier array)
 *
 * Optionally shows a personalized greeting using the Practitioner's name.
 */
function PatientSummary({ patient, practitionerName }: PatientSummaryProps) {
  const name = extractPatientName(patient);
  const gender = patient.gender
    ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
    : "Unknown";
  const dob = patient.birthDate ?? "Not recorded";
  const nationalId = extractNationalId(patient);

  return (
    <div className="space-y-6">
      {/* Practitioner greeting */}
      {practitionerName && (
        <div className="rounded-xl bg-primary-50 px-6 py-4 ring-1 ring-primary-100">
          <p className="text-base text-primary-800">
            Welcome back,{" "}
            <span className="font-semibold">Dr. {practitionerName}</span>
          </p>
          <p className="mt-0.5 text-sm text-primary-600">
            Here is the clinical summary for your current patient.
          </p>
        </div>
      )}

      {/* Patient card */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-gray-100">
        {/* Card header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-5">
          <h2 className="text-xl font-semibold text-white">Patient Summary</h2>
          <p className="mt-0.5 text-sm text-primary-100">
            Demographic record from the Shared Health Record (SHR)
          </p>
        </div>

        {/* Card body — demographic fields */}
        <div className="divide-y divide-gray-100">
          <DemographicRow label="Full Name" value={name} />
          <DemographicRow label="Gender" value={gender} />
          <DemographicRow label="Date of Birth" value={dob} />
          <DemographicRow
            label="National ID"
            value={nationalId ?? "Not found"}
            muted={!nationalId}
          />
        </div>

        {/* Card footer — resource metadata */}
        <div className="bg-gray-50 px-6 py-3">
          <p className="text-xs text-gray-400">
            FHIR Resource ID:{" "}
            <span className="font-mono text-gray-500">{patient.id ?? "—"}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

interface DemographicRowProps {
  label: string;
  value: string;
  muted?: boolean;
}

/** Single row inside the patient demographic card */
function DemographicRow({ label, value, muted }: DemographicRowProps) {
  return (
    <div className="flex items-center justify-between px-6 py-4">
      <span className="text-sm font-medium text-gray-500">{label}</span>
      <span
        className={`text-sm font-semibold ${muted ? "text-gray-300 italic" : "text-gray-800"}`}
      >
        {value}
      </span>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract a human-readable name from the Patient resource.
 * Prefers "official" use, falls back to the first entry.
 */
function extractPatientName(patient: fhirclient.FHIR.Patient): string {
  const names = patient.name;
  if (!names || names.length === 0) return "Unknown Patient";

  const official =
    names.find((n: { use?: string }) => n.use === "official") ?? names[0];

  if (official.text) return official.text;

  const given = official.given?.join(" ") ?? "";
  const family = official.family ?? "";
  return `${given} ${family}`.trim() || "Unknown Patient";
}

/**
 * Search the Patient's identifier array for a National ID.
 *
 * We look for identifiers whose `system` URL contains common patterns
 * for national identity systems (e.g., "national-id", "NID", "citizen").
 * This is intentionally broad to work across countries.
 */
function extractNationalId(patient: fhirclient.FHIR.Patient): string | null {
  const identifiers = (
    patient as unknown as {
      identifier?: Array<{
        system?: string;
        value?: string;
        type?: { text?: string; coding?: Array<{ code?: string }> };
      }>;
    }
  ).identifier;

  if (!identifiers) return null;

  // Heuristic: look for an identifier whose system or type hints at a national ID
  const nationalPatterns = [
    /national/i,
    /nid/i,
    /citizen/i,
    /passport/i,
    /identity/i,
  ];

  for (const id of identifiers) {
    const systemStr = id.system ?? "";
    const typeText = id.type?.text ?? "";
    const typeCodes = id.type?.coding?.map((c) => c.code ?? "").join(" ") ?? "";

    const searchable = `${systemStr} ${typeText} ${typeCodes}`;

    if (nationalPatterns.some((p) => p.test(searchable))) {
      return id.value ?? null;
    }
  }

  // Fallback: return the first identifier's value if nothing matched
  return identifiers[0]?.value ?? null;
}

export default PatientSummary;
