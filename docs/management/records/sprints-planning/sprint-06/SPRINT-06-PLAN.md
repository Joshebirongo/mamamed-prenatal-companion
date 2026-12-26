# Sprint 06 – Sprint Planning

**Document Code:** PLN-SPR-006  
**Project:** MamaMed Prenatal Companion  
**Planning Date:** 2026-12-22  
**Proposed Sprint Period:** 2026-12-22 to 2026-12-29  
**Scrum Master / Developer:** Jonathan Shebirongo  
**Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion  
**GitHub Project:** https://github.com/users/Joshebirongo/projects/6

## 1. Sprint Goal

Complete and verify the essential backend workflows required for the MamaMed MVP within one development week, building on the PostgreSQL foundation and staff authentication implementation already merged from Sprint 05.

## 2. Sprint Backlog

| Reference | Issue | Priority | Expected Outcome |
|---|---|---|---|
| [MPC-S06-1] | Complete Sprint 5 carry-over and deliver the MamaMed MVP backend | Critical | Coordinate carry-over work and verify the Definition of Done. |
| [MPC-S06-2] | Complete authentication and clinic-level authorization | Critical | Protect business routes using authentication, role, and clinic checks. |
| [MPC-S06-3] | Implement mother registration and consent management | Critical | Register mothers and record explicit consent. |
| [MPC-S06-4] | Implement maternal visit calendar and visit management | High | Generate planned visits and record attendance, absence, and postponement. |
| [MPC-S06-5] | Implement reminder scheduling and missed-visit follow-up | High | Schedule consent-aware reminders and support follow-up with simulated delivery. |
| [MPC-S06-6] | Add backend tests, API documentation, and MVP verification | Critical | Verify workflows and document API and setup. |

## 3. Sprint 5 Carry-over

- #30: verify and finish the backend API structure.
- #34: complete route-level authentication and authorization; PR #38 already contains the initial implementation.
- #35: implement mother registration and consent.
- #36: complete backend tests and API documentation.
- #31 and #32: deleted; original contents unavailable and not recreated.
- #33: duplicate of #30 and already closed.

## 4. Implementation Order

1. Finish authentication and clinic-level authorization.
2. Implement mother registration and explicit consent.
3. Implement visit generation and visit status management using existing calendar rules.
4. Implement reminder scheduling and missed-visit follow-up with simulated delivery.
5. Add automated tests, API documentation, and setup verification.

## 5. Definition of Done

- Acceptance criteria are met.
- Implementation follows the project definition and existing database schema.
- Changes are committed on their own issue branches.
- Relevant automated tests are run and results recorded.
- Role and clinic restrictions are enforced server-side.
- No secrets or real patient data are committed.
- Documentation matches implemented behaviour.

## 6. Scope and Constraints

**Included:** Staff authentication and authorization; mother registration and consent; visit calendar and status workflows; attendance, absence, and postponement; simulated reminders and logs; missed-visit follow-up; backend tests and API documentation.

**Deferred:** Live SMS/WhatsApp integration; mother self-service accounts or native applications; clinical diagnosis or medical advice; features identified as Version 2 in the project definition.

## 7. Risks and Mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| Scope exceeds one week | High | Prioritize secure registration and visit workflows; defer live provider integration. |
| Existing schema differs from assumptions | High | Inspect models and constraints before implementation. |
| Clinic access is inconsistently enforced | High | Apply and test authorization at every protected route. |
| Insufficient testing time | High | Add tests alongside each feature. |
| Simulation mistaken for live delivery | Medium | Label reminder delivery as simulated. |

## 8. Expected Sprint Outcome

A testable backend MVP for staff access, mother registration and consent, visit management, simulated reminders, and missed-visit follow-up, with API documentation and reproducible setup instructions.

**Planning Note:** If time becomes constrained, unfinished work must be reported accurately rather than marked complete.

## Document Control

| Field | Description |
|---|---|
| Document Code | PLN-SPR-006 |
| Version | 1.0 |
| Project | MamaMed Prenatal Companion |
| Prepared By | Jonathan Shebirongo |
| Last Updated | 2026-12-22 |

**End of Document**

## 9. Delivery Status (as of 2026-12-27)

The Sprint 06 backlog has been implemented and all scoped GitHub issues are closed. The planned timebox remains 2026-12-22 to 2026-12-29; this status is recorded before the planned end date.

| Issue | Deliverable | GitHub status | Evidence |
|---|---|---|---|
| #39 | Sprint 5 carry-over coordination and MVP backend delivery | Closed | Parent delivery issue closed on 2026-12-22. |
| #40 | Authentication and clinic-level authorization | Closed | Authentication implementation PR #38 merged; Sprint 06 issue closed on 2026-12-22. |
| #41 | Mother registration and consent | Closed | PR #46 merged on 2026-12-22. |
| #42 | Visit calendar and visit management | Closed | PR #47 merged on 2026-12-23. |
| #43 | Reminder scheduling and missed-visit follow-up | Closed | PR #55 merged on 2026-12-23. |
| #44 | Backend tests, API documentation, and MVP verification | Closed | PR #58 merged on 2026-12-26. |
| #45 | Sprint records and Sprint 06 planning documentation | Closed | PR #45 merged on 2026-12-22. |

**Verification evidence:** On 2026-12-27, the local test suite completed with 42 tests passed and 0 failed against the isolated PostgreSQL database `mamamed_test`. GitHub Actions completed successfully on the merged `main` commit `37d08ee`, including Node.js 22, Node.js 24, and the high-severity dependency audit.

**Configuration correction included with this record:** the API server now reads `API_PORT` first, then `PORT`, and defaults to `3000`. This matches the `API_PORT` setting already used in the local environment.

## 10. Remaining limitations (not Sprint 06 blockers)

- SMS and WhatsApp delivery remains simulated; no external messaging provider is connected.
- No frontend is included yet.
- CORS must be configured with an explicit frontend origin before browser integration.
- `/health` reports API process health only; it does not confirm database readiness.
- List endpoints do not yet provide pagination.
- Calendar rules require review by qualified local health professionals before real-world clinical use.
- The MVP has not been described as production-deployed or clinically validated.

## Document Control Update

| Field | Description |
|---|---|
| Version | 1.1 – Delivery status update |
| Last Updated | 2026-12-27 |

