# Sprint Review Meeting Minutes – Sprint 03

**Document Code:** ACT-SR-003  
**Project:** MamaMed Prenatal Companion  
**Sprint:** Sprint 03  
**Review Date:** Not recorded  
**Sprint Start Date:** 2026-11-30*  
**Sprint End Date:** 2026-12-04*  
**Scrum Master:** Jonathan Shebirongo  
**Product Owner:** Not assigned  
**Project Reviewer / Instructor:** Cristian Camilo (`Cristianco9`)  
**Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion  
**GitHub Project:** https://github.com/users/Joshebirongo/projects/6  

\*The dates above are based on the available Sprint 03 GitHub activity: the first identified Sprint 03 issue was created on 2026-11-30, and the database-structure issue was closed on 2026-12-07. Confirm them against the official sprint schedule before final approval.

---

## 1. Participants

The project is being developed individually. The following people are associated with the project; actual meeting attendance was not available in the records reviewed.

| Name | Role | Attendance |
|---|---|---|
| Cristian Camilo (`Cristianco9`) | Project Reviewer / Instructor | present |
| Jonathan Shebirongo (`Joshebirongo`) | Scrum Master and Sole Developer | present |

**Additional Stakeholders:**

No additional stakeholders or Product Owner were identified for this sprint.

## 2. Sprint Goal Evaluation

**Working Sprint Goal:**

Complete the remaining design work from Sprint 02 and define the structure and organization of the MamaMed database so that the project can move toward database implementation.

*Note: This goal is reconstructed from the identified Sprint 03 issues and completed repository work. A separately recorded Sprint Goal was not available.*

**General Outcome:**

The identified Sprint 03 work was completed in GitHub. The outstanding Sprint 02 database and class diagrams were completed, and the database structure was further organized through the relational model/schema work.

The database diagram was added to the repository on 2026-11-30 and updated on 2026-12-01. The class diagram was also added on 2026-11-30 and updated on 2026-12-01. The issue titled “Schema” was closed on 2026-12-07. As clarified by the developer, this task concerned the structure and organization of the database.

**Sprint Performance Summary:**

- **Identified Sprint 03 issues:** 2 (#19 and #21).
- **Identified issues closed:** 2.
- **Identified issues still open:** 0.
- **Completion rate among the two identified Sprint 03 issues:** 100%.
- **Planned Story Points:** Not recorded.
- **Completed Story Points:** Not available.
- **Velocity:** Not calculated because verified Story Point values were not available.

The 100% figure applies only to the two Sprint 03 issues identified in the accessible GitHub records. It should not be treated as a complete sprint-wide percentage if another backlog item was assigned but is not visible in those records.

**Sprint Goal Achievement:**

The identified goal was achieved: the remaining design diagrams were completed, and the database structure was organized at the design/model level. This work prepared the project for the next step: creating the database schema in PostgreSQL and preparing initial data.

The SQL database schema and live PostgreSQL setup are reported under Sprint 04, not as completed Sprint 03 implementation work.

## 3. Sprint Backlog Review

| ID | Backlog Item | GitHub Status | Planned SP | Completed SP |
|---|---|---|---:|---:|
| #19 | Complete the issues pending for Sprint 02 | Closed – 2026-11-30 | Not recorded | Not recorded |
| #21 | Schema – define the structure and organization of the database | Closed – 2026-12-04 | Not recorded | Not recorded |
| | **Total identified items** | **2 Closed** | **Not recorded** | **Not calculable** |

**Related Sprint 02 Items Completed During This Work:**

| ID | Backlog Item | GitHub Status |
|---|---|---|
| #17 | Database diagram | Closed – 2026-11-30 |
| #18 | Class diagram | Closed – 2026-11-30 |

Issue #19 tracked the completion of the pending Sprint 02 work. Issues #17 and #18 were originally Sprint 02 items; they are shown separately here to avoid counting them as additional Sprint 03 backlog items.

**Important Considerations:**

- Story Point totals are not reported because verified estimates were not available.
- GitHub issue closure confirms the recorded status, but does not by itself prove formal acceptance by the instructor.
- Issue #21 had no detailed description or comments in GitHub. Its scope in this report is based on the developer's clarification that it concerned the structure and organization of the database.

## 4. Product Increment Demonstration

The Sprint 03 increment consists mainly of design and data-model documentation. It does not represent a running database or a deployed application.

| ID | Increment / Deliverable | Description | Evidence |
|---|---|---|---|
| INC-001 | Database relational diagram | Added and then updated the relational database model to show the planned tables, attributes, keys, and relationships. | `docs/resources/` – database diagram; commits `c3a188c` and `b9e5464` |
| INC-002 | Class diagram | Added and updated the class diagram to describe the planned application classes and their relationships. | `docs/resources/` – class diagram; commits `a98daf3` and `5dad985` |
| INC-003 | Database structure / schema organization | Organized the database structure as a design task, providing a basis for the SQL schema work planned for the following sprint. | GitHub issue #21, closed 2026-12-07 |

**Demonstration Environment:**

- **Application URL:** Not available.
- **Database environment:** The logical data model was prepared; PostgreSQL schema implementation is documented in Sprint 04.
- **Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion
- **GitHub Project:** https://github.com/users/Joshebirongo/projects/6
- **Deployment:** No application deployment was identified.
- **Review meeting date:** Not recorded.
- **Meeting format:** Not confirmed.

**Demonstration Notes:**

The database diagram presents the planned relational structure of MamaMed, while the class diagram describes the corresponding application-level classes. These artefacts help clarify how the main project concepts and records are organized before implementation.

The database structure was treated as a design deliverable in this sprint. The creation of the SQL tables, insertion of initial data, and PostgreSQL-to-Node.js connection were completed as Sprint 04 work.

## 5. Acceptance Criteria Validation

The available GitHub issues do not contain detailed acceptance criteria. The following table records the issue status and repository evidence without claiming formal instructor approval.

| Backlog Item | Evidence Reviewed | Result | Observations |
|---|---|---|---|
| #19 – Complete pending Sprint 02 work | Issue #19 is closed. The database and class diagram issues #17 and #18 are also closed. | Completed in GitHub; reviewer confirmation not recorded | The pending Sprint 02 design tasks were completed. |
| #21 – Schema | Issue #21 is closed. The database relational model is present in the repository. | Completed in GitHub; reviewer confirmation not recorded | The issue body was empty; its database-structure scope was clarified by the developer. |

**Project Reviewer Feedback:**

No specific written acceptance or feedback from Cristian Camilo was available in the issue records reviewed for this report. Add the instructor's actual comments after the review, if applicable.

## 6. Pending Items and Unfinished Work

No unfinished work was identified among the two Sprint 03 issues visible in the available GitHub records.

The next technical step was to move from the database model to the actual PostgreSQL schema, populate initial records, verify relationships and constraints, and prepare backend connectivity. Those activities are recorded under Sprint 04.

## 7. Product Backlog Updates

| ID | Backlog Update | Type | Status / Next Step |
|---|---|---|---|
| PB-001 | Implement the database structure in PostgreSQL | Next implementation step | Addressed during Sprint 04 |
| PB-002 | Prepare initial roles, settings, calendar rules, and test data | Database preparation | Addressed during Sprint 04 |
| PB-003 | Prepare PostgreSQL and Node.js integration | Backend preparation | Addressed during Sprint 04 |

These items describe the next technical work and should not be interpreted as additional Sprint 03 issues.

## 8. Sprint Review Summary

**Delivered Value:**

Sprint 03 completed the remaining identified design work from Sprint 02 and clarified the organization of the MamaMed database. The database and class diagrams provided a clearer technical foundation for implementation.

**Main Achievements:**

1. Completed the outstanding database diagram and class diagram work.
2. Added and revised the relational database model.
3. Defined the database structure and organization as preparation for PostgreSQL implementation.

**Next Priority:**

Create the PostgreSQL schema from the agreed data model, insert initial data, test database relationships and constraints, and prepare the connection with the Node.js backend.

**Project Reviewer Final Assessment:**

A formal final assessment from the project reviewer was not available when this report was prepared. The instructor's review and approval should be recorded separately when confirmed.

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
| Document Title | Sprint Review Meeting Minutes – Sprint 03 |
| Document Code | ACT-SR-003 |
| Version | 1.0 |
| Project | MamaMed Prenatal Companion |
| Organization | PrimeTek Africa - Codecamp Academy |
| Program | Advanced Full-Stack Software Development |
| Prepared By | Jonathan Shebirongo |
| Last Updated | 2026-12-5 |

**End of Document**

---

## Preparation Notes (not part of the formal minutes)

- The identified Sprint 03 issues were #19 and #21. Issue #20 was not present in the accessible issue search results, so no title or status has been invented for it.
- Issue #21 had no body or comments. Its meaning as the database's structure and organization comes from the developer's clarification.
- Database diagram commits: `c3a188c` (added 2026-11-30) and `b9e5464` (updated 2026-12-01).
- Class diagram commits: `a98daf3` (added 2026-11-30) and `5dad985` (updated 2026-12-01).
- The actual PostgreSQL schema file was committed in Sprint 04; it is not described as a Sprint 03 implementation deliverable.
- Meeting date, attendance, Story Points, and formal instructor approval were not available and remain marked for confirmation.
