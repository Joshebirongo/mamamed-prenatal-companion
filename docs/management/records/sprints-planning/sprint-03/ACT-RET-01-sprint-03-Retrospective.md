# Sprint Retrospective Meeting Minutes – Sprint 03

**Document Code:** ACT-RET-03  
**Project:** MamaMed Prenatal Companion  
**Sprint:** Sprint 03  
**Retrospective Date:** Not recorded  
**Sprint Start Date:** 2026-11-30*  
**Sprint End Date:** 2026-12-04*  
**Scrum Master:** Jonathan Shebirongo  
**Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion  
**GitHub Project:** https://github.com/users/Joshebirongo/projects/6  

\*Dates are inferred from the available Sprint 03 GitHub activity and should be checked against the official sprint schedule.

---

## 1. Participants

| Name | Role | Attendance |
|---|---|---|
| Jonathan Shebirongo | Scrum Master / Sole Developer | present |
| Cristian Camilo (`Cristianco9`) | Instructor / Project Reviewer | present |

**Meeting Notes:**

MamaMed was developed individually during this sprint. The instructor provided project review and guidance. The actual attendance for a retrospective meeting was not available in the records reviewed.

## 2. Overall Sprint Evaluation

**Sprint Goal:**

Complete the remaining design tasks from Sprint 02 and define the structure and organization of the MamaMed database before implementing it in PostgreSQL.

**General Assessment:**

The identified Sprint 03 tasks were completed. The database and class diagrams were added and revised, and the database structure was organized for the implementation phase.

The work helped move the project from system design toward database development. However, the logical model still needed to be translated into SQL tables and tested in a real PostgreSQL database. That implementation work was planned for Sprint 04.

**Sprint Completion:**

- Identified Sprint 03 issues: 2.
- Identified issues closed: 2.
- Completion rate among identified issues: 100%.
- Story Points: Not recorded; velocity was not calculated.

**Important Accomplishments:**

- Completed the remaining database and class diagram tasks from Sprint 02.
- Added and updated the relational database diagram.
- Defined the database structure and organization for the next implementation stage.

## 3. What Went Well?

| ID | Positive Aspect | Impact | Explanation |
|---|---|---|---|
| POS-001 | Completion of pending design work | High | The database and class diagram tasks left from Sprint 02 were completed. |
| POS-002 | Clearer database organization | High | Organizing the database structure helped clarify the main tables and their relationships before writing SQL. |
| POS-003 | Iterative diagram updates | Medium | The database and class diagrams were revised after their initial addition, improving the design documentation. |
| POS-004 | Preparation for implementation | High | The completed design work provided a reference for creating the PostgreSQL schema in the next sprint. |
| POS-005 | Independent task ownership | Medium | The project tasks were managed and completed individually, with instructor guidance where available. |

**Discussion Questions:**

- **What helped achieve the sprint goal?** Completing the remaining design tasks and focusing on the database structure.
- **Which practices worked well?** Creating the model first and updating the diagrams instead of moving directly to SQL implementation.
- **What should continue in future sprints?** Keeping the database diagram, class diagram, and project requirements consistent.

## 4. What Challenges Did We Face?

| ID | Challenge / Difficulty | Root Cause | Impact |
|---|---|---|---|
| IMP-001 | Organizing the database structure | The project required several related records, and their relationships had to be represented clearly. | High |
| IMP-002 | Keeping the database and class diagrams consistent | Both diagrams describe related parts of the system but use different modelling views. | Medium |
| IMP-003 | Revising diagrams after their initial creation | The first versions needed further review and adjustment. | Medium |
| IMP-004 | Moving from a logical model to implementation | A diagram alone does not create tables, keys, constraints, or working database access. | High |

**Discussion Questions:**

- **Which task required the most attention?** Defining and organizing the database structure and checking how the entities relate.
- **Were there major software bugs?** Sprint 03 was mainly design and modelling work; no application bug results were recorded.
- **What technical knowledge needed improvement?** Relational database design, primary and foreign keys, and the translation of a data model into PostgreSQL.
- **What should be done earlier next time?** Review the relationships and constraints before creating the SQL tables.

## 5. What Can We Improve?

| ID | Improvement Opportunity | Expected Benefit | Priority |
|---|---|---|---|
| MEJ-001 | Review table relationships and foreign keys before implementing the schema. | Fewer structural changes during database implementation. | High |
| MEJ-002 | Break database implementation into schema creation, seed data, relationship tests, and backend connection. | Clearer tasks and easier progress tracking. | High |
| MEJ-003 | Keep the relational diagram updated when the database structure changes. | Better consistency between documentation and implementation. | High |
| MEJ-004 | Test database constraints with sample records early. | Earlier detection of invalid relationships or missing constraints. | High |
| MEJ-005 | Ask for instructor feedback when important database design decisions are unclear. | Better validation before implementation. | Medium |

## 6. Improvement Action Items

| ID | Action Item | Related Improvement | Responsible | Due Date |
|---|---|---|---|---|
| ACT-001 | Create the PostgreSQL tables from the agreed database structure. | MEJ-001 | Jonathan Shebirongo | Sprint 04 |
| ACT-002 | Insert the initial roles, system settings, and calendar rules. | MEJ-002 | Jonathan Shebirongo | Sprint 04 |
| ACT-003 | Prepare synthetic test records and verify foreign-key relationships and constraints. | MEJ-004 | Jonathan Shebirongo | Sprint 04 |
| ACT-004 | Update the database diagram if implementation requires an approved structural change. | MEJ-003 | Jonathan Shebirongo | Throughout Sprint 04 |
| ACT-005 | Request instructor feedback on unresolved database design decisions. | MEJ-005 | Jonathan Shebirongo | During Sprint 04 |

**Success Criteria:**

The improvement actions will be considered successful when the PostgreSQL schema is created, initial data is inserted, database relationships and constraints are tested, and the backend can establish a successful connection to the database.

## 7. Team Agreements and Commitments

**Technical Agreements:**

- Keep the database diagram consistent with the implemented schema.
- Use primary keys, foreign keys, and constraints to protect data integrity.
- Use synthetic records for development and testing.
- Keep database credentials out of the Git repository.

**Collaboration Agreements:**

- Ask the instructor for feedback when a significant design decision needs review.
- Report technical blockers early.
- Keep GitHub issues updated as tasks progress.

**Process Improvements:**

- Divide database work into small tasks.
- Test each stage before moving to the next.
- Record important configuration decisions, including database name and timezone.

**Follow-up:**

- The actions above were intended to guide Sprint 04.
- Jonathan Shebirongo was responsible for the development tasks.
- Their progress should be reviewed in the next retrospective.

## 8. Retrospective Summary

**Key Takeaways:**

1. Completing the database and class diagrams made the system structure clearer.
2. The database design needed to be translated into actual PostgreSQL tables and constraints before backend integration.
3. Breaking the next phase into schema creation, seed data, testing, and connection setup would make the work easier to manage.

**Main Improvement Priority:**

Move carefully from database design to implementation: create the schema, test its relationships, and keep the diagrams and SQL structure consistent.

**Expected Outcome for the Next Sprint:**

Sprint 04 should produce a working PostgreSQL database with initial data, tested relationships and constraints, and a verified connection from the Node.js project.

---

## Document Control

| Field | Description |
|---|---|
| Document Title | Sprint Retrospective Meeting Minutes – Sprint 03 |
| Document Code | ACT-RET-03 |
| Version | 1.0 |
| Project | MamaMed Prenatal Companion |
| Organization | PrimeTek Africa - Codecamp Academy |
| Program | Advanced Full-Stack Software Development |
| Prepared By | Jonathan Shebirongo |
| Last Updated | 2026-12-05 |

**End of Document**
