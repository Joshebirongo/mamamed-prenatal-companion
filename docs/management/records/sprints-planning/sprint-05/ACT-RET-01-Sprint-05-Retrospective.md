# Sprint Retrospective Meeting Minutes – Sprint 05

**Document Code:** ACT-RET-005  
**Project:** MamaMed Prenatal Companion  
**Sprint Period:** 2026-12-15 to 2026-12-19  
**Status Date:** 2026-12-22  
**Scrum Master / Developer:** Jonathan Shebirongo  
**Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion

## 1. Participants

No formal retrospective attendance record was available. This document records observations from project history, not minutes of a confirmed meeting.

| Name | Role | Attendance |
|---|---|---|
| Jonathan Shebirongo | Scrum Master / Developer | Not confirmed |
| Cristian Camilo | Instructor / Reviewer | Not confirmed |

## 2. Overall Sprint Evaluation

**Sprint Goal:** Prepare the backend foundation and begin secure staff access and maternal registration workflows.

The database containerization issue was closed and staff authentication was merged in PR #38. Backend structure, authorization integration, mother registration, tests, and API documentation still require completion.

Issues #31 and #32 were deleted; #33 duplicated #30. The deleted issue contents cannot be confirmed.

**Completion Metrics:** Story Points and a reliable overall completion rate are not available. Issue #29 is closed; issues #30, #34, #35, and #36 remain open.

## 3. What Went Well?

| ID | Positive Aspect | Impact | Evidence |
|---|---|---|---|
| POS-001 | PostgreSQL containerization | High | Issue #29 was closed. |
| POS-002 | Staff authentication | High | PR #38 was merged on 2026-12-18. |
| POS-003 | Existing data models | High | Models exist for mothers, consent, visits, calendar rules, reminders, and follow-up. |
| POS-004 | Continued project review | Medium | Work continued to be refined during development. |

## 4. Challenges and Difficulties

| ID | Challenge | Impact | Evidence |
|---|---|---|---|
| IMP-001 | Backend tasks remained incomplete | High | #30, #34, #35, and #36 remain open. |
| IMP-002 | Duplicate issue tracking | Medium | #33 duplicated #30. |
| IMP-003 | Deleted issue history | Medium | #31 and #32 are deleted. |
| IMP-004 | Authorization not integrated across business routes | High | Middleware exists, but route-level work remains. |
| IMP-005 | End-to-end verification outstanding | High | Registration, tests, and API documentation remain open. |

## 5. What Can Be Improved?

| ID | Improvement | Expected Benefit | Priority |
|---|---|---|---|
| MEJ-001 | Keep one canonical issue per task. | Avoid backlog confusion. | High |
| MEJ-002 | Add acceptance criteria before implementation. | Clearer completion checks. | High |
| MEJ-003 | Integrate authorization with each business route. | Reduce security gaps. | High |
| MEJ-004 | Test each feature before moving to the next. | Find defects earlier. | High |
| MEJ-005 | Keep sprint records synchronized with repository work. | Reliable project history. | Medium |
| MEJ-006 | Prioritize MVP scope and defer non-essential integrations. | Better delivery within the timebox. | High |

## 6. Improvement Action Items

| ID | Action | Related Improvement | Responsible | Due |
|---|---|---|---|---|
| ACT-001 | Use one canonical issue per Sprint 06 deliverable. | MEJ-001 | Jonathan Shebirongo | Sprint 06 planning |
| ACT-002 | Add scope and acceptance criteria to each issue. | MEJ-002 | Jonathan Shebirongo | Sprint 06 planning |
| ACT-003 | Apply authentication, role, and clinic checks to protected routes. | MEJ-003 | Jonathan Shebirongo | Sprint 06 |
| ACT-004 | Add tests for each backend workflow. | MEJ-004 | Jonathan Shebirongo | Sprint 06 |
| ACT-005 | Keep issue and sprint documentation synchronized. | MEJ-005 | Jonathan Shebirongo | Throughout Sprint 06 |
| ACT-006 | Keep live messaging integration outside the one-week MVP timebox. | MEJ-006 | Jonathan Shebirongo | Sprint 06 |

## 7. Team Agreements

- Use GitHub issues as the source of truth for tasks.
- Keep bracketed references in issue titles.
- Use a separate branch for each implementation issue.
- Commit each issue's work with a clear message.
- Enforce clinic-level access on the server.
- Use synthetic data for development and tests.
- Keep reminder delivery simulated.
- Record blockers and unfinished work honestly.

## 8. Retrospective Summary

Sprint 05 established backend foundations, but the main application workflows remain unfinished. Sprint 06 should focus on authentication and authorization, mother registration and consent, visit management, reminder/follow-up simulation, and tests/documentation.

**Main Improvement Priority:** Reduce scope to essential MVP workflows and verify each one before moving forward.

**Record Limitation:** This is a status record reconstructed from repository and issue history, not a confirmed retrospective meeting.

## Document Control

| Field | Description |
|---|---|
| Document Code | ACT-RET-005 |
| Version | 1.0 – Status record |
| Project | MamaMed Prenatal Companion |
| Prepared By | Jonathan Shebirongo |
| Last Updated | 2026-12-22 |

**End of Document**