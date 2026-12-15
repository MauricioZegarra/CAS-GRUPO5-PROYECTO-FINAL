# MediFácil — Traceability matrix

Version 1.1.0 · generated 2026-12-14 by `npm run quality`

| Requirement | Description | Verified by | Result |
|---|---|---|---|
| RF-01 | Register a medication with validated data | TC-01, TC-02, TC-03, TC-04, TC-05, TC-11, TC-12, TC-13, TC-14, TC-15, TC-16, TC-17, TC-18, TC-19, TC-20, TC-46, TC-47, TC-48, TC-49, TC-50, TC-51, TC-52, TC-53, TC-54, TC-55, TC-56, TC-90, E2E-01, E2E-02 | PASS |
| RF-02 | Build the reminder schedule of the whole treatment | TC-06, TC-07, TC-08, TC-21, TC-22, TC-23, TC-24, TC-25, TC-26, TC-27, TC-28, TC-29, E2E-01 | PASS |
| RF-03 | Remind at each dose time (local notification) | TC-83, TC-84, TC-85, TC-86, TC-92, TC-100, TC-101, TC-102 | PASS |
| RF-04 | Log each dose as taken or skipped | TC-09, TC-30, TC-34, TC-35, TC-36, TC-37, TC-38, TC-39, TC-40, TC-41, TC-42, TC-43, TC-44, TC-45, TC-103, TC-109, E2E-03 | PASS |
| RF-05 | Show history, missed doses and adherence | TC-10, TC-31, TC-32, TC-33, TC-67, TC-68, TC-69, TC-70, TC-71, TC-72, TC-79, TC-80, TC-81, TC-87, TC-108, E2E-05 | PASS |
| RF-06 | Postpone a reminder 10 min, up to 3 times | TC-57, TC-58, TC-59, TC-60, TC-61, TC-62, TC-85, E2E-04 | PASS |
| RF-07 | Correct mistakes: undo a log, confirm a removal | TC-63, TC-64, TC-65, TC-66, E2E-03, E2E-06 | PASS |
| RF-08 | Share an adherence report with the doctor | TC-73, TC-74, TC-75, TC-76, TC-77, TC-78, TC-82, TC-91, TC-104, TC-105, TC-106, TC-107, E2E-07 | PASS |
| RF-09 | Use the app in Spanish or English | TC-88, TC-89, TC-90, TC-91, TC-92, TC-93, TC-94, TC-95, TC-96, TC-97, E2E-12 | PASS |
| RF-10 | Switch between day and night mode | TC-95, TC-96, TC-97, TC-98, TC-99, E2E-13 | PASS |
| RF-11 | Loading screen and introduction on first use | TC-95, E2E-14 | PASS |
| RNF-01 | Main task in 3 taps or fewer | E2E-01, E2E-03 | PASS |
| RNF-02 | Reminder at the dose time (deviation ≤ 1 min) | TC-84 | PASS |
| RNF-03 | Screen response in 2 s or less | E2E-09 | PASS |
| RNF-04 | Health data stored only on the device | TC-110, E2E-08, E2E-10 | PASS |
| RNF-05 | Domain test coverage of 80% or more | coverage 100% lines / 100% branches | PASS |
