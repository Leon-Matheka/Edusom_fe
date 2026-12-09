# Edusom seed data (FAKE, development only)

Kenyan CBC junior school (Grades 7-9), academic year 2026.

| File | Contents |
|---|---|
| users.csv | 35 users: 9 teachers, 14 students, 12 parents (no passwords) |
| login_credentials.csv | username, email, role, dev password. DEV ONLY - add to .gitignore |
| subjects.csv | The 9 compulsory junior school learning areas |
| classes.csv | Grade 7B and Grade 8A, with class teachers |
| class_subjects.csv | Which teacher teaches which subject in which class (18 rows) |
| enrollments.csv | 7 students in each class (14 rows) |
| parent_links.csv | Parent-student links with relationship (14 rows; 2 parents have 2 children) |
| performance.csv | 14 students x 9 subjects x 3 terms = 378 rows, with score, level, points |

Load order: users -> subjects -> classes -> class_subjects -> enrollments -> parent_links -> performance.

Levels follow the KJSEA 8-point scale:
EE1 90-100 (8), EE2 75-89 (7), ME1 58-74 (6), ME2 41-57 (5),
AE1 31-40 (4), AE2 21-30 (3), BE1 11-20 (2), BE2 1-10 (1).

All names and emails (@edusom.test) are invented. Never seed login_credentials.csv into a real deployment.
