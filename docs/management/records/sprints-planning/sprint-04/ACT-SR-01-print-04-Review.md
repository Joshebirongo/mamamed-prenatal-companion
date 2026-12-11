# Sprint Review Meeting Minutes – Sprint 04

**Document Code:** ACT-SR-004  
**Project:** MamaMed Prenatal Companion  
**Sprint:** Sprint 04  
**Review Date:** 2026-12-11  
**Sprint Start Date:** 2026-12-07  
**Sprint End Date:** 2026-12-11  
**Scrum Master:** Jonathan Shebirongo  
**Product Owner:** Not assigned  
**Project Reviewer / Instructor:** Cristian Camilo (`Cristianco9`)  
**Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion  
**GitHub Project:** https://github.com/users/Joshebirongo/projects/6  

---

## 1. Participants

The project is being developed individually. The following people are associated with the project; actual meeting attendance was not available in the records reviewed.

| Name | Role | Attendance |
|---|---|---|
| Cristian Camilo (`Cristianco9`) | Project Reviewer / Instructor | present|
| Jonathan Shebirongo (`Joshebirongo`) | Scrum Master and Sole Developer | present |

**Additional Stakeholders:**

No additional stakeholders or Product Owner were identified for this sprint.

## 2. Sprint Goal Evaluation

**Sprint Goal:**

Prepare the MamaMed PostgreSQL database for development by creating the schema, inserting initial data, checking database relationships and constraints, and preparing the connection with the Node.js backend.

**General Outcome:**

**Achieved based on the GitHub records available on 2026-12-10.** The parent Sprint 04 issue (#22) and all six identified sub-issues (#23–#28) were closed by 2026-12-10, one day before the planned sprint end date.

The PostgreSQL schema was created, initial roles and settings were inserted, calendar rules were prepared, synthetic test data was added, database relationships and constraints were checked, and a connection from the Node.js project to PostgreSQL was tested successfully.

**Sprint Performance Summary:**

- **Parent issue:** #22 – closed 2026-12-10.
- **Identified sub-issues:** 6 (#23–#28).
- **Sub-issues closed:** 6.
- **Sub-issues still open:** 0.
- **Completion rate among identified sub-issues:** 100%.
- **Planned Story Points:** Not recorded.
- **Completed Story Points:** Not available.
- **Velocity:** Not calculated because verified Story Point values were not available.

The sprint was scheduled to end on 2026-12-11. This report records the work status available on 2026-12-10; it does not invent a final meeting date or instructor approval.

**Sprint Goal Achievement:**

The database preparation and initial backend connectivity objectives were achieved. The successful connection test confirms that the Node.js project can access the PostgreSQL database. It does not mean that all backend API endpoints or complete application features have been implemented.

## 3. Sprint Backlog Review

| ID | Backlog Item | GitHub Status | Planned SP | Completed SP |
|---|---|---|---:|---:|
| #23 | Insert initial roles into the database | Closed – 2026-12-07 | Not recorded | Not recorded |
| #24 | Prepare initial system settings | Closed – 2026-12-07 | Not recorded | Not recorded |
| #25 | Prepare initial calendar rules | Closed – 2026-12-08 | Not recorded | Not recorded |
| #26 | Insert test data into the database | Closed – 2026-12-10 | Not recorded | Not recorded |
| #27 | Test database relationships and constraints | Closed – 2026-12-10 | Not recorded | Not recorded |
| #28 | Prepare PostgreSQL and backend integration | Closed – 2026-12-10 | Not recorded | Not recorded |
| | **Total** | **6 Closed / 0 Open** | **Not recorded** | **Not calculable** |

**Parent Issue:**

Issue #22, “Database Preparation and Backend Integration,” was closed on 2026-12-10.

**Important Considerations:**

- The completion rate is based on the six identified sub-issues, not Story Points.
- GitHub issue closure records the task status; it does not by itself prove formal acceptance by the instructor.
- The database contains synthetic development/test records. These should not be treated as real patient records.
- The reminder workflow was prepared with scheduled records; no live SMS or WhatsApp provider integration is claimed.

## 4. Product Increment Demonstration

The Sprint 04 increment is a prepared PostgreSQL database and a tested connection from Node.js. It is a backend foundation, not a complete deployed application.

| ID | Increment / Deliverable | Description | Evidence |
|---|---|---|---|
| INC-001 | PostgreSQL database schema | Created the SQL schema for 13 tables: `roles`, `clinics`, `users`, `system_settings`, `audit_logs`, `mothers`, `consents`, `calendar_rules`, `children`, `visits`, `reminders`, `follow_up_cases`, and `follow_up_attempts`. | Commit `55da97b` – Project schema created |
| INC-002 | Initial roles | Inserted the three initial application roles: `SYSTEM_ADMIN`, `CLINIC_MANAGER`, and `HEALTH_WORKER`. `NGO_OFFICER` remains a V2 role. | GitHub issue #23 |
| INC-003 | Initial system settings | Inserted four initial settings: reminder sending time (`09:00`), reminder retry limit (`1`), maximum follow-up attempts (`3`), and follow-up list generation time (`08:00`). | GitHub issue #24 |
| INC-004 | Calendar rules | Inserted 16 active rules covering antenatal, postnatal, and immunization visits. | GitHub issue #25 |
| INC-005 | Synthetic test data | Added one clinic, two clinic users, two mother records, two child records, consent records, 28 planned visits, and 56 scheduled reminder records. | GitHub issue #26 |
| INC-006 | Relationship and constraint checks | Checked the database relationships and constraints using the prepared test records. | GitHub issue #27 |
| INC-007 | PostgreSQL and Node.js connection | Configured a PostgreSQL connection using the Node.js `pg` Pool and tested database access. The test returned the database name `mamamed_db` and a count of three roles. | Commit `140ab7d` – PostgreSQL and Node.js integration |

**Database Configuration:**

- **Database name:** `mamamed_db`
- **Database timezone:** `Africa/Lubumbashi`
- **Database access:** Tested with the application database user `developer`.
- **Node.js database library:** `pg` using a connection pool.
- **Environment variables:** Database credentials are kept in the local `.env` file and must not be committed to Git.

**Calendar and Reminder Preparation:**

The initial calendar rules include eight antenatal contacts, three postnatal contacts, and five immunization contacts. The reminder records were prepared for the D-2 and D-1 schedule at 09:00 local time, subject to the consent and visit rules defined for the MVP.

The `08:00` follow-up-list generation time was entered as an initial setting. It should be treated as a configurable initial value unless formally approved as the clinic's operating time.

**Demonstration Environment:**

- **Application URL:** Not available; no deployed application was identified.
- **Database:** Local PostgreSQL database `mamamed_db`.
- **Backend:** Node.js project using the `pg` package.
- **Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion
- **GitHub Project:** https://github.com/users/Joshebirongo/projects/6
- **Demonstration date:** Not recorded.
- **Meeting format:** Not confirmed.

**Demonstration Notes:**

The database connection test successfully connected to `mamamed_db`, queried the roles table, and returned three roles. This confirms basic database connectivity and read access for the application database user.

The work does not demonstrate completed API routes, frontend integration, live SMS/WhatsApp delivery, or production deployment. Those items should be evaluated only when implemented and tested.

## 5. Acceptance Criteria Validation

The GitHub issues did not provide detailed acceptance criteria in their descriptions. The following table records the completed tasks and available technical evidence.

| Backlog Item | Evidence Reviewed | Result | Observations |
|---|---|---|---|
| #23 – Initial roles | Three initial roles inserted. | Completed in GitHub; reviewer confirmation not recorded | `NGO_OFFICER` remains deferred to V2. |
| #24 – Initial system settings | Four initial settings inserted. | Completed in GitHub; reviewer confirmation not recorded | The `08:00` follow-up-list time is an initial configurable value. |
| #25 – Initial calendar rules | Sixteen active rules inserted. | Completed in GitHub; reviewer confirmation not recorded | Calendar content should be validated by a qualified maternal-health professional before real-world use. |
| #26 – Test data | Synthetic records, 28 visits, and 56 reminders prepared. | Completed in GitHub; reviewer confirmation not recorded | Test records are not real patient data. |
| #27 – Relationships and constraints | Database relationship and constraint checks performed. | Completed in GitHub; reviewer confirmation not recorded | No detailed automated test report was available in the reviewed issue data. |
| #28 – PostgreSQL and backend integration | Node.js connection test succeeded and queried the database. | Completed in GitHub; reviewer confirmation not recorded | This verifies basic connectivity, not full API functionality. |

**Project Reviewer Feedback:**

No specific written acceptance or final assessment from Cristian Camilo was available in the GitHub records reviewed for this report. Add his actual comments after the review, if applicable.

## 6. Pending Items and Unfinished Work

No unfinished work was identified among the six Sprint 04 sub-issues at the time this report was prepared.

The following are limitations of the current increment, not failed Sprint 04 issues:

- The Node.js connection test does not represent a complete backend API.
- Live SMS and WhatsApp provider integration is not part of the current MVP demonstration; reminder records were prepared in the database.
- No production deployment was identified.
- Calendar rules require validation by a qualified maternal-health professional before real-world use.

## 7. Product Backlog Updates

The Sprint 04 work provides a database foundation for future backend development.

| ID | Backlog Direction | Type | Suggested Next Step |
|---|---|---|---|
| PB-001 | Build backend services and API routes using the PostgreSQL connection. | Implementation | Define and prioritize the first API endpoints. |
| PB-002 | Add input validation and application-level authorization. | Security / Validation | Enforce clinic and role access rules in backend operations. |
| PB-003 | Add automated tests for database-backed operations. | Testing | Test successful operations, invalid data, and permission restrictions. |
| PB-004 | Keep the database diagram and SQL schema synchronized. | Documentation | Update both when an approved schema change is made. |

These are proposed next steps, not confirmed Sprint 05 commitments.

## 8. Sprint Review Summary

**Delivered Value:**

Sprint 04 moved MamaMed from a database design into a prepared PostgreSQL database. The project now has its initial schema, roles, settings, calendar rules, synthetic test data, checked relationships, and a successful Node.js database connection.

**Main Achievements:**

1. Created the PostgreSQL schema containing 13 tables.
2. Inserted three initial application roles, four settings, and 16 calendar rules.
3. Prepared synthetic test data, including 28 visits and 56 reminder records.
4. Checked database relationships and constraints.
5. Tested the PostgreSQL connection from Node.js successfully.

**Outstanding Development Scope:**

The database and connection are prepared, but the application still requires backend API implementation, application-level authorization, automated tests, and subsequent frontend integration.

**Project Reviewer Final Assessment:**

A formal final assessment from the project reviewer was not available when this report was prepared. Instructor feedback and approval should be recorded after confirmation.

---

## 9. Approval and Attendance Confirmation

| Participant | Role | Approval / Confirmation | Date |
|---|---|---|---|
| Cristian Camilo (`Cristianco9`) | Project Reviewer / Instructor | To be confirmed | Not recorded |
| Jonathan Shebirongo (`Joshebirongo`) | Scrum Master and Sole Developer | To be confirmed | Not recorded |

---

## Document Control

| Field | Description |
|---|---|
| Document Title | Sprint Review Meeting Minutes – Sprint 04 |
| Document Code | ACT-SR-004 |
| Version | 1.0 |
| Project | MamaMed Prenatal Companion |
| Organization | PrimeTek Africa - Codecamp Academy |
| Program | Advanced Full-Stack Software Development |
| Prepared By | Jonathan Shebirongo – Scrum Master and Sole Developer |
| Last Updated | 2026-12-10 |

**End of Document**

---

## Preparation Notes (not part of the formal minutes)

- Parent issue #22 and sub-issues #23–#28 are closed in GitHub as of 2026-12-10.
- The planned sprint end date is 2026-12-11; the work items were closed one day earlier.
- Story Point values and velocity were not available and have not been invented.
- The schema commit is `55da97b`; the database diagram update is `a2525ea`; the PostgreSQL/Node.js integration commit is `140ab7d`.
- The `.env` file contains credentials and must remain excluded from Git.
- The database seed records are synthetic test data, not actual patient records.
- Meeting date, attendance, and instructor approval remain to be confirmed.
