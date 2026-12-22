# SecureDesk — IT Support Operations Lab

An independent, AI-assisted portfolio simulation for entry-level managed IT support. No employer affiliation, no employer systems, no actual production IT experience implied. Three fictional clients share a queue of seven tickets and six Windows-style endpoints. All data are invented.

## Project overview

| Component | Implementation |
| --- | --- |
| Automation | Windows PowerShell; deterministic synthetic records and dry-run workflows |
| Processing | Java 21 standard library; validation and rule-based classification |
| Dashboard | Static HTML, CSS and JavaScript; no backend, login or external dependencies |
| Verification | 17/17 counted automated checks passed in owner-provided Windows output (1 PowerShell + 8 Java + 8 Node.js) |
| Hosting | Static GitHub Pages |

**Reproducibility:** See [Windows evidence](tests/windows-evidence.txt), [initial local evidence](tests/evidence.txt), and [test scope and limitations](TEST-RESULTS.md). The reported Windows build used Java/javac 21.0.12 and Node.js 24.20.0; it completed with zero input warnings. Local rendering was confirmed by the owner. See the separate dashboard verification report for the latest scope and limitations.

## Try it (no tools required)

Download or clone the full repository (extract it first if using ZIP), then open `docs/index.html` in your browser. It works from local files because the bundled `data.js` is loaded as a normal script (no fetch, login, network or backend). [Open the public dashboard](https://mvahora2023.github.io/securedesk/).

1. Filter Aster Works + P1, select SD-101, record diagnostic review and examine the escalation reason.
2. Select SD-104 (security / P1); escalate to an authorized security lead rather than attempting unauthorized investigation.
3. Select Boreal Studio / SD-103, see low free space, and compare endpoint health.
4. Examine DEP-01 preview, DEP-02 synthetic success and DEP-03 synthetic failure. No software is installed.
5. Reset restores the original snapshot. Browser actions only update in-memory demo state; no data is sent or stored.

## Dashboard features

- Searchable ticket inbox and sidebar workspaces.
- Troubleshooting checklists, escalation, resolution and session activity.
- Endpoint profiles, knowledge base and deployment prerequisite dry runs.
- Guided recruiter scenario and light/dark themes.

## Architecture
```text
scripts/Generate.ps1
        | deterministic TSV (tickets / devices / deployments)
        v
fixtures/ -----> src/Lab.java (validation, priority, health, aggregation)
                         |
                         v
                   docs/data.js
                         |
                         v
      docs/index.html + style.css + app.js + workspace.js (browser-only interaction)

scripts/Diagnostics.ps1 -LocalReadOnly ---> console only (never fixtures/site)
```

- PowerShell generator defines synthetic records and computes simulated deployment log lines using a 20 GB disk prerequisite; preview does not execute anything.
- Java 21 standard library reads UTF-8 TSV, checks header/row shape, IDs, duplicate records, allowed fields and relevant relationships. Invalid ticket evidence is Unknown and flagged for escalation; malformed rows are excluded and reported. Invalid device evidence is Unknown unless explicitly offline. Invalid deployment records are Unknown. A structurally invalid file stops the build.
- The website consumes the **actual Java output**. The bundled fixtures were subsequently reproduced byte-for-byte by the owner on Windows.
- Local-only diagnostic results are never used in public data.

## Rules (illustrative; not an employer SLA)

Impact and urgency each 1–3 (higher means more affected users / more time-sensitive). Security or score 6 = P1; score 4–5 = P2; score 2–3 = P3. Invalid evidence = Unknown. Escalate P1, security, offline endpoints or unknown evidence. Health: offline first, otherwise unknown evidence, otherwise under 20 GB free, stopped service or >=3 system errors = Attention; all others Healthy. Simulation does not represent actual SLA or root cause.

## Reproduce on Windows

Prerequisites for author only: Windows PowerShell 5.1 or PowerShell 7, Java 21 (JDK recommended; `java` and `javac` on PATH), optional existing Node.js for JS tests. No elevated privileges. Do not weaken system execution policy. Run from extracted repository root:

```powershell
# Inspect the scripts first. If Windows blocks a downloaded script, review it
# and follow your local security policy rather than bypassing protection.
.\scripts\Build.ps1
.\scripts\Diagnostics.ps1
Start-Process .\docs\index.html
```

Build checks regenerated TSV hashes against the included fixtures, compiles with javac if present (source-file mode otherwise), runs Java validation, generates docs/data.js and runs Node checks if available. For deliberate fixture edits, update the baseline and tests first. No packages are installed. No commands alter Windows services.

For real local diagnostics ONLY if you choose:
```powershell
.\scripts\Diagnostics.ps1 -LocalReadOnly
```
Displays Spooler status, system drive free GB, whether an adapter is up (not proof of Internet reachability), and count of System Error events in the past 24 hours capped at 100. Unknown on permission errors; never outputs event messages, IPs, hostnames, secrets or identifiers. Do not redirect, copy or publish diagnostic output. No outbound connectivity probe.

## Data format

Each UTF-8 TSV file has an exact header (see fixtures), tab-delimited fields, one record per line; no embedded tabs or multiline fields. IDs are uppercase letters, hyphen, digits. Records are synthetic; no PII, no local machine telemetry. Errors display without raw malformed lines. JSON is emitted as a local JS data assignment with escaped strings and deterministic key ordering.

## Interview walkthrough (90 seconds)
- "I built an AI-assisted, simulated multi-client IT service desk, designed to practice support fundamentals. PowerShell creates deterministic inventory and deployment logs, Java validates and triages them, and the dashboard displays that result."
- "Here is an outage ticket. Its high impact and urgency produces P1. I'll document the diagnostic review and escalate because the endpoint is offline; I won't restart a service without authorization."
- "Here are the health cards and the simulated deployment failure. I can explain the 20 GB prerequisite and why an unknown or failed check needs investigation."
- "The Java tests demonstrate classification, bad input, failure and consistent counts. The public site needs no backend. The demo actions are temporary and never touch a real system."

## Limits
Tiny fixed dataset; illustrative priorities, no real ticketing integration, SLA timers, authentication, persistence, installations, endpoint agents, production logging or actual security investigation. Deployment results are fictional. UI timelines are scenario notes, not observed incident history. Read TEST-RESULTS.md and PUBLISH.md before sharing.

## Dashboard verification

See [dashboard verification](V2-REVIEW.md) and [test transcript](tests/v2-evidence.txt) for the current UI checks and prior Windows verification scope.
