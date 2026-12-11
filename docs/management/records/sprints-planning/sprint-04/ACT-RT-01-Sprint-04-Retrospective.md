# Sprint Retrospective Meeting Minutes – Sprint 04

**Document Code:** ACT-RET-04  
**Project:** MamaMed Prenatal Companion  
**Sprint:** Sprint 04  
**Retrospective Date:** Not recorded (report prepared 2026-12-10)  
**Sprint Start Date:** 2026-12-07  
**Sprint End Date:** 2026-12-11  
**Scrum Master:** Jonathan Shebirongo  
**Repository:** https://github.com/Joshebirongo/mamamed-prenatal-companion  
**GitHub Project:** https://github.com/users/Joshebirongo/projects/6  

---

## 1. Participants

| Name | Role | Attendance |
|---|---|---|
| Jonathan Shebirongo | Scrum Master / Sole Developer | present |
| Cristian Camilo (`Cristianco9`) | Instructor / Project Reviewer | present |

**Meeting Notes:**

The project was developed individually. The instructor was the project reviewer. Actual attendance at a Sprint 04 retrospective meeting was not available in the records reviewed.

## 2. Overall Sprint Evaluation

**Sprint Goal:**

Prepare the MamaMed database for development by creating the PostgreSQL schema, inserting initial data, checking relationships and constraints, and preparing the Node.js connection.

**General Assessment:**

All six identified Sprint 04 sub-issues and the parent issue were closed in GitHub by 2026-12-10, one day before the planned sprint end date.

The database schema was created with 13 tables. Initial roles, system settings, and calendar rules were inserted. Synthetic test records were prepared, database relationships and constraints were checked, and the Node.js project successfully connected to PostgreSQL using the `pg` package.

**Sprint Completion:**

- Parent issue #22: Closed.
- Identified sub-issues: 6.
- Closed sub-issues: 6.
- Completion rate among identified sub-issues: 100%.
- Story Points: Not recorded; velocity was not calculated.

**Important Accomplishments:**

- Created the PostgreSQL schema and prepared the database.
- Inserted initial roles, settings, calendar rules, and synthetic test data.
- Checked database relationships and constraints.
- Established and tested the Node.js-to-PostgreSQL connection.

## 3. What Went Well?

| ID | Positive Aspect | Impact | Explanation |
|---|---|---|---|
| POS-001 | Database schema created | High | The logical database model was translated into a PostgreSQL schema containing 13 tables. |
| POS-002 | Initial data prepared | High | Roles, settings, calendar rules, and synthetic test records were inserted, making the database ready for development tests. |
| POS-003 | Relationships and constraints checked | High | Testing the database structure helped verify how the tables are connected and how invalid relationships are restricted. |
| POS-004 | Node.js database connection succeeded | High | The `pg` Pool connection test confirmed that the backend project could connect to `mamamed_db` and query the roles table. |
| POS-005 | Configuration issues resolved | Medium | Database access, permissions, and timezone issues were investigated and corrected during the sprint. |
| POS-006 | Sprint tasks tracked in GitHub | Medium | The parent task and six sub-issues were closed after the work was completed. |

**Discussion Questions:**

- **What helped achieve the sprint goal?** Breaking database preparation into roles, settings, calendar rules, test data, constraint checks, and backend connection tasks.
- **Which practices worked well?** Testing the database connection and querying the roles table before moving on to broader backend work.
- **What should continue?** Keeping credentials out of Git, checking database access with the application user, and verifying the results of SQL operations.

## 4. What Challenges Did We Face?

| ID | Challenge / Difficulty | Root Cause | Impact |
|---|---|---|---|
| IMP-001 | Database name was initially incorrect | The database was first created/referenced with a typo and had to be renamed to `mamamed_db`. | Medium |
| IMP-002 | PostgreSQL authentication failed for the application user | The database user and password configuration needed to be corrected. | High |
| IMP-003 | Permission denied when accessing database tables | The `developer` database user did not initially have the required schema, table, and sequence privileges. | High |
| IMP-004 | Reminder timestamps used an incorrect timezone | The initial timezone configuration used a Europe/Paris setting instead of the project timezone. | Medium |
| IMP-005 | Environment configuration needed adjustment | The `.env` file was moved to the project root so the Node.js configuration could load it correctly. | Medium |

**Discussion Questions:**

- **Which task required the most troubleshooting?** Establishing PostgreSQL access for the `developer` database user and granting the required permissions.
- **Were there technical issues?** Yes. Authentication, database privileges, database naming, and timezone configuration required troubleshooting.
- **How were the issues resolved?** The database name was corrected, the application user was configured with the required permissions, and the database timezone was set to `Africa/Lubumbashi`.
- **What should be done earlier next time?** Verify database credentials, privileges, timezone, and environment-variable loading before starting application integration.

## 5. What Can We Improve?

| ID | Improvement Opportunity | Expected Benefit | Priority |
|---|---|---|---|
| MEJ-001 | Verify database name, credentials, and permissions at the beginning of setup. | Reduce connection and authentication delays. | High |
| MEJ-002 | Set and verify the project timezone before generating scheduled dates and reminders. | Avoid incorrect reminder timestamps. | High |
| MEJ-003 | Test the database using the same restricted user that the application will use. | Detect missing privileges before backend development. | High |
| MEJ-004 | Keep environment-variable setup documented and exclude secret files from Git. | Protect credentials and make local setup easier to reproduce. | High |
| MEJ-005 | Add repeatable tests for database queries and constraints. | Detect database errors earlier as backend features are added. | High |
| MEJ-006 | Keep the SQL schema and database diagram synchronized. | Prevent differences between documentation and implementation. | Medium |

## 6. Improvement Action Items

| ID | Action Item | Related Improvement | Responsible | Due Date |
|---|---|---|---|---|
| ACT-001 | Verify database credentials and application-user permissions before adding new backend operations. | MEJ-001 / MEJ-003 | Jonathan Shebirongo | Next development sprint |
| ACT-002 | Keep `Africa/Lubumbashi` as the project database timezone and verify scheduled timestamps during tests. | MEJ-002 | Jonathan Shebirongo | Next development sprint |
| ACT-003 | Keep `.env` out of Git and document the required variable names without exposing credentials. | MEJ-004 | Jonathan Shebirongo | Before sharing setup instructions |
| ACT-004 | Add tests for database-backed operations and invalid relationships. | MEJ-005 | Jonathan Shebirongo | During backend implementation |
| ACT-005 | Update the database diagram whenever an approved schema change is made. | MEJ-006 | Jonathan Shebirongo | Throughout development |

**Success Criteria:**

The improvement actions will be considered successful when new backend operations can use the database without repeated configuration problems, scheduled timestamps use the correct timezone, credentials remain private, and database changes are covered by tests and reflected in the documentation.

## 7. Team Agreements and Commitments

**Technical Agreements:**

- Use the `developer` database account for normal application access rather than the PostgreSQL administrator account.
- Keep database credentials in local environment configuration and never commit `.env`.
- Verify database permissions and timezone when configuring a new environment.
- Keep the database diagram and SQL schema consistent.
- Use synthetic test data during development.

**Collaboration Agreements:**

- Ask the instructor for feedback when important architecture or database decisions need review.
- Report blockers early.
- Keep GitHub issues and commit messages clear and up to date.

**Process Improvements:**

- Test each database preparation step before moving to the next.
- Separate database administration permissions from application permissions.
- Add automated tests as backend functionality is introduced.
- Avoid treating a successful connection test as proof that all API features are complete.

**Follow-up:**

- The action items will guide the next development phase.
- Jonathan Shebirongo is responsible for the implementation tasks.
- Progress should be reviewed during the next retrospective.

## 8. Retrospective Summary

**Key Takeaways:**

1. Dividing database preparation into smaller tasks helped complete the schema, seed data, relationship checks, and backend connection.
2. Authentication, permissions, and timezone configuration can delay integration if they are not checked early.
3. A successful PostgreSQL connection is an important foundation, but the next phase still needs API implementation, validation, authorization, and tests.

**Main Improvement Priority:**

Make backend development more reliable by testing database access, permissions, timezone handling, and data operations early, while keeping credentials secure.

**Expected Outcome for the Next Sprint:**

The next development phase can build on the prepared database and connection. Proposed priorities include implementing the first backend API operations, applying input validation and role-based access rules, and adding tests for database-backed functionality. These are proposed directions and should be confirmed during the next sprint planning.

---

## Document Control

| Field | Description |
|---|---|
| Document Title | Sprint Retrospective Meeting Minutes – Sprint 04 |
| Document Code | ACT-RET-04 |
| Version | 1.0 |
| Project | MamaMed Prenatal Companion |
| Organization | PrimeTek Africa - Codecamp Academy |
| Program | Advanced Full-Stack Software Development |
| Prepared By | Jonathan Shebirongo |
| Last Updated | 2026-12-11 |

**End of Document**
