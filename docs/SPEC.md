# PROJECT: CAREER360 – THE FUTURE OF STUDENT, FACULTY & CAREER MANAGEMENT

## 1. YOUR ROLE

Act as a world-class senior full-stack developer, software architect, database engineer, UI/UX designer, cybersecurity engineer and product designer.

Your task is to design and develop a complete, fully functional, futuristic web application named CAREER360.

Do not create just a landing page or frontend prototype.

Build a complete working full-stack application with:
- Frontend
- Backend
- Database
- Authentication
- Role-based authorization
- Student portal
- Faculty portal
- Academic management
- Learning management
- Coding practice platform
- Daily puzzle system
- Career management
- Resume builder
- Placement management
- Analytics dashboards
- Notifications
- File uploads
- Admin controls

Every major feature must work with actual data persistence.

Do not leave buttons non-functional. Do not create fake dashboards that display hardcoded numbers as if they were real data.

If a feature requires an external API that is unavailable, provide a working local implementation and clearly identify the limitation.

---

# 2. PROJECT VISION

CAREER360 is an all-in-one digital ecosystem for college students, faculty members, placement officers and administrators.

The objective is to combine the functionality of:

- Google Classroom
- Moodle
- Notion
- LinkedIn
- LeetCode
- HackerRank
- Naukri
- Canva Resume Builder
- College ERP
- Academic timetable management systems

Into ONE unified platform.

The application should eliminate the need for students and faculty to switch between different platforms.

The platform must provide academic management, learning resources, skill development, coding practice, placement preparation and career tracking.

Target users:
1. Students
2. Faculty members
3. Placement officers
4. Super administrators

---

# 3. DESIGN SYSTEM – MOST IMPORTANT

Create an extremely futuristic, premium, next-generation technology interface.

The design should resemble a combination of:
- Cyberpunk technology dashboards
- Futuristic AI operating systems
- Premium SaaS dashboards
- Advanced developer platforms
- Sci-fi command centers

## Color theme

Primary background: #050505

Secondary background: #0B0B0B

Card background: #101010

Neon red: #FF1744

Neon green: #39FF88

Text primary: #FFFFFF

Text secondary: #A0A0A0

Borders: #242424

Use red for:
- Important alerts
- Critical actions
- Deadlines
- Active highlights

Use neon green for:
- Successful operations
- Completed tasks
- Progress
- Positive statistics
- Selected indicators

## Visual requirements

- Deep black background throughout the application.
- Neon red and green accent lighting.
- Glassmorphism cards.
- Subtle glowing borders.
- Smooth hover animations.
- Animated progress indicators.
- Futuristic typography.
- Professional icons.
- Responsive layouts.
- Premium dashboard cards.
- Animated charts.
- Clean spacing.
- Modern sidebar navigation.
- Beautiful loading animations.
- Skeleton loading states.
- Smooth page transitions.
- Subtle background grid effects.
- Optional animated particle effects, without compromising performance.

Avoid excessive glow effects. The interface must look professional, not childish or overcrowded.

Use a consistent design system throughout every page.

Create both desktop and mobile responsive layouts.

Add a dark futuristic login page with animated CAREER360 branding.

---

# 4. AUTHENTICATION AND ROLE MANAGEMENT

Implement secure authentication with the following roles.

## Student registration

Students should register using:
- Full name
- Email
- Password
- Student ID
- Department
- Course
- Year
- Semester
- Section

## Faculty registration

Faculty details:
- Full name
- Official email
- Faculty ID
- Department
- Designation
- Assigned subjects

Faculty accounts should require administrator approval before accessing faculty management features.

## Admin authentication

Administrator accounts must be created securely through a protected setup process, not through public registration.

## Role-based dashboard

After login, automatically redirect users according to their role:

Student → Student Dashboard

Faculty → Faculty Dashboard

Placement Officer → Placement Dashboard

Administrator → Admin Dashboard

Implement:
- Secure sessions
- Password hashing through the authentication provider
- Role-based route protection
- Authorization checks on backend operations
- Logout
- Forgot password
- Account management
- Session expiration

Never trust frontend-only role checks.

---

# 5. STUDENT MANAGEMENT SYSTEM

Create a complete student portal.

## Student dashboard

Display:
- Welcome message
- Student profile
- Attendance percentage
- Current semester
- Current CGPA
- Today's timetable
- Upcoming classes
- Assignment deadlines
- Recently uploaded notes
- Daily puzzle
- Coding progress
- Upcoming exams
- Placement readiness score
- Notifications

Create attractive dashboard cards and interactive graphs.

## Student profile

Allow students to:
- Edit personal details
- Upload profile picture
- View academic details
- View department and semester
- Add technical skills
- Add certifications
- Add projects
- Add internships
- Add achievements
- Add GitHub and LinkedIn links

## Student academic dashboard

Show:
- Subject-wise attendance
- Subject-wise marks
- Internal assessment results
- Assignment status
- Exam schedules
- Academic progress

Students must only see their own private academic records.

---

# 6. FACULTY MANAGEMENT SYSTEM

This is a critical module.

Create a separate faculty portal.

Faculty members should have the ability to manage their assigned students, subjects and academic activities.

## Faculty dashboard

Display:
- Total assigned students
- Assigned subjects
- Today's classes
- Upcoming classes
- Pending assignments
- Submitted assignments
- Attendance summary
- Recent student activity
- Notifications

## Faculty notes upload system

Create a fully functional notes management module.

Faculty should be able to:

1. Select department.
2. Select course.
3. Select semester.
4. Select subject.
5. Select section or make notes available to all sections.
6. Enter topic name.
7. Enter description.
8. Upload files.
9. Publish notes.

Supported formats:
- PDF
- DOC
- DOCX
- PPT
- PPTX
- XLS
- XLSX
- Images
- ZIP, where permitted

Each uploaded document should display:
- File name
- Subject
- Topic
- Faculty name
- Upload date
- File size
- Download button

## Important notes visibility logic

Any student belonging to the selected department, course, semester and authorized section should be able to access the uploaded notes.

If faculty selects "All Sections", all eligible sections should see the notes.

Students must be able to:
- Browse notes
- Search notes
- Filter by subject
- Filter by semester
- View uploaded date
- Preview supported files
- Download notes
- Bookmark important notes

Faculty should be able to:
- Edit notes metadata
- Replace files
- Delete their own notes
- Unpublish notes

Only authorized faculty and administrators can modify published notes.

Use secure file storage and verify permissions before downloads.

## Faculty assignment management

Faculty can:
- Create assignments
- Add descriptions
- Upload reference files
- Set deadlines
- Assign to specific subjects and sections
- View submissions
- Download submissions
- Grade assignments
- Add feedback

Students can:
- View assignments
- Upload their submissions
- Check deadlines
- View grades
- View faculty feedback

## Faculty attendance management

Implement:
- Select subject
- Select class
- Select date
- View enrolled students
- Mark present or absent
- Edit attendance with an audit trail
- Generate attendance reports

Students can view their attendance records.

## Faculty timetable

Faculty should be able to view:
- Daily schedule
- Weekly schedule
- Subject allocation
- Classroom
- Class timing

---

# 7. SMART TIMETABLE AND SCHEDULE MANAGEMENT

Create a centralized schedule management module.

There must be three different views:

1. Student timetable
2. Faculty timetable
3. Administrator timetable management

## Student timetable

Display:
- Day
- Time
- Subject
- Faculty name
- Classroom
- Section

Create a modern weekly timetable with color-coded subjects.

## Faculty timetable

Show assigned lectures and free periods.

## Administrator timetable management

Admin should be able to:
- Create timetable
- Assign faculty
- Assign subject
- Assign classroom
- Select semester
- Select section
- Set start and end times
- Edit schedules
- Delete schedules

## Schedule validation

Prevent:
- Faculty timetable conflicts
- Classroom conflicts
- Duplicate class slots
- Student section timetable conflicts

Display upcoming events and send notifications for timetable changes.

Add a calendar view and a weekly schedule view.

---

# 8. CAREER MANAGEMENT MODULE

Create a complete professional career development platform.

## A. RESUME BUILDER

Build an interactive resume generator.

Features:
- Personal information
- Professional summary
- Education
- Technical skills
- Projects
- Internships
- Work experience
- Certifications
- Achievements
- Languages
- GitHub URL
- LinkedIn URL

Provide at least four professional resume templates.

Allow:
- Live preview
- Edit resume
- Save resume
- Change template
- Download PDF
- Create multiple resumes

Add a resume completeness indicator.

Provide optional AI-based suggestions for improving resume content, using a secure backend integration if an AI provider is configured.

Never expose API keys in frontend code.

## B. JOB APPLICATION TRACKER

Students should be able to add:
- Company
- Job role
- Location
- Salary package
- Application date
- Job link
- Job description
- Resume used
- Interview date
- Application status

Application statuses:
- Applied
- Under Review
- Shortlisted
- Assessment
- Interview
- Selected
- Rejected

Provide:
- Kanban board
- List view
- Search
- Filters
- Application statistics
- Interview reminders

## C. JOB DISCOVERY

Create a job listing portal.

Include:
- Company name
- Job role
- Job description
- Required skills
- Eligibility
- Location
- Package
- Application deadline
- External application link

Allow students to search and filter jobs.

Placement officers and authorized admins can publish verified placement opportunities.

Do not pretend to have live job portal integration unless a real API is configured.

## D. PLACEMENT DASHBOARD

Display:
- Total job applications
- Shortlisted applications
- Upcoming interviews
- Selected companies
- Resume completion
- Coding performance
- Aptitude performance
- Skill readiness
- Career readiness score

All statistics must be dynamically calculated from database records.

---

# 9. DAILY PUZZLE SYSTEM

Create an engaging Daily Brain Challenge section.

This should make students visit CAREER360 every day.

Create daily challenges in the following categories:

1. Logical reasoning
2. Mathematical aptitude
3. Programming puzzles
4. Pattern recognition
5. Database puzzles
6. Output prediction
7. Debugging challenges
8. General technical knowledge

## Daily puzzle interface

Display:
- Today's puzzle
- Difficulty
- Category
- Question
- Timer
- Answer field or options
- Submit button
- Hint button
- Explanation after submission

## Gamification

Implement:
- Daily streaks
- Points
- Leaderboard
- Weekly rankings
- Puzzle history
- Achievement badges
- Correct answer percentage

Do not allow users to repeatedly earn points by submitting the same puzzle.

Use server-side validation for scoring.

Provide an administrator interface to create and schedule new puzzles.

Seed the application with at least 30 sample puzzles.

---

# 10. COURSE-BASED CODING PRACTICE PLATFORM

This is one of the most important modules.

Create a dedicated coding platform inside CAREER360, inspired by LeetCode and HackerRank.

Students should be able to practice questions based on their academic subjects and courses.

Create the following coding and technical practice categories.

## A. Data Structures and Algorithms (DSA)

Topics:
- Arrays
- Strings
- Linked Lists
- Stacks
- Queues
- Trees
- Graphs
- Searching
- Sorting
- Recursion
- Dynamic Programming

## B. Object-Oriented Programming (OOPS)

Topics:
- Classes and Objects
- Inheritance
- Polymorphism
- Encapsulation
- Abstraction
- Constructors
- Interfaces
- Exception Handling

## C. Database Management Systems (DBMS)

Topics:
- SQL Queries
- Joins
- Normalization
- Primary Keys
- Foreign Keys
- Transactions
- Indexing
- ACID Properties

## D. Operating Systems (OS)

Topics:
- Process Management
- CPU Scheduling
- Memory Management
- Deadlocks
- Paging
- Synchronization
- Threads
- File Systems

## E. Computer Networks

Topics:
- OSI Model
- TCP/IP
- IP Addressing
- Routing
- DNS
- HTTP/HTTPS
- Network Security

## F. Programming Languages

Support practice in:
- C
- C++
- Java
- Python
- JavaScript

## Coding platform interface

Create a professional coding workspace with:

LEFT PANEL:
- Problem statement
- Description
- Input/output format
- Constraints
- Examples
- Hints

RIGHT PANEL:
- Code editor
- Language selector
- Run button
- Submit button
- Test results
- Execution output

BOTTOM PANEL:
- Test cases
- Compilation status
- Runtime
- Submission history

## Coding platform functionality

- Problem search
- Subject filters
- Difficulty filters
- Topic filters
- Code editor
- Syntax highlighting
- Sample test cases
- Submission history
- Progress tracking
- Leaderboard

Implement a secure code execution architecture.

Do not execute arbitrary user-submitted code directly inside the application server.

Use an isolated execution service or a supported sandbox provider, such as Judge0, configured through backend environment variables.

If the sandbox is not configured, implement a clearly labelled practice/demo mode with predefined questions and test results. Never claim real code execution when it is simulated.

For DBMS, implement a safe SQL practice environment using a restricted database or isolated sandbox. Never expose the production database to student-submitted SQL.

## Coding progress dashboard

Show:
- Total problems solved
- Easy problems solved
- Medium problems solved
- Hard problems solved
- Subject-wise progress
- Weekly coding activity
- Current streak
- Accuracy percentage

Seed at least 40 coding questions across all the subjects.

---

# 11. EXAM AND ASSESSMENT MODULE

Create an online assessment system.

Faculty should be able to:
- Create tests
- Select subjects
- Add MCQs
- Add coding questions
- Set duration
- Set total marks
- Set start and end time
- Publish assessments
- View student results

Students should be able to:
- View upcoming assessments
- Start available tests
- Answer questions
- Submit tests
- View results when authorized

Implement:
- Countdown timer
- Automatic submission on timeout
- Server-side score calculation
- Attempt history
- Performance analytics

---

# 12. NOTIFICATION SYSTEM

Create a unified notification center.

Notifications should be generated when:
- Faculty uploads notes.
- New assignments are published.
- Assignment deadlines approach.
- Timetable changes occur.
- New tests are published.
- New job opportunities are added.
- Interview dates are approaching.
- Faculty provides assignment feedback.
- Puzzle streak reminders are due.

Implement:
- Read/unread state
- Notification history
- Notification categories
- In-app notification badge

---

# 13. ADMINISTRATOR CONTROL PANEL

Create a separate super-admin dashboard.

Admin should be able to manage:

- Students
- Faculty
- Departments
- Courses
- Semesters
- Sections
- Subjects
- Faculty assignments
- Timetables
- Notes
- Assignments
- Attendance
- Jobs
- Puzzles
- Coding questions
- Assessments
- Announcements
- User roles

Admin dashboard analytics:
- Total students
- Total faculty
- Department-wise students
- Active users
- Assignment completion
- Average attendance
- Coding participation
- Placement statistics

Include user activation, deactivation, and faculty approval workflows.

Every sensitive admin action must be authorized on the backend and recorded in an audit log.

---

# 14. DATABASE ARCHITECTURE

Use PostgreSQL through Supabase.

Design a properly normalized database.

Create the following tables, adjusting the schema when necessary:

1. profiles
2. departments
3. courses
4. semesters
5. sections
6. subjects
7. student_enrollments
8. faculty_assignments
9. student_profiles
10. faculty_profiles
11. education
12. projects
13. resumes
14. notes
15. assignments
16. assignment_submissions
17. attendance
18. timetables
19. exams
20. exam_questions
21. exam_attempts
22. exam_answers
23. jobs
24. job_applications
25. saved_jobs
26. skills
27. skill_requirements
28. coding_problems
29. coding_submissions
30. daily_puzzles
31. puzzle_attempts
32. leaderboards
33. notifications
34. announcements
35. achievements
36. audit_logs

Requirements:
- Use UUID primary keys.
- Create proper foreign keys.
- Add database indexes.
- Use created_at and updated_at timestamps.
- Define appropriate constraints.
- Configure Row Level Security.
- Implement secure storage policies.
- Prevent unauthorized access to academic records.
- Protect student and faculty information.
- Create database migrations.
- Provide seed data.

Explain all database relationships in the documentation.

---

# 15. RECOMMENDED TECHNOLOGY STACK

Use the following stack unless the environment requires an equivalent.

Frontend:
- React.js
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide React
- React Router
- Recharts
- React Hook Form
- Zod

Backend:
- Supabase
- PostgreSQL
- Supabase Authentication
- Supabase Storage
- Supabase Row Level Security

Additional:
- Monaco Editor or CodeMirror
- React PDF or a reliable PDF generation library
- Judge0 API for isolated coding execution
- Optional AI API through secure backend functions

Deployment:
- Vercel for frontend
- Supabase for backend/database

Use environment variables for all secrets.

Provide an .env.example file without real credentials.

---

# 16. REQUIRED WEBSITE PAGES

Build all these pages.

PUBLIC:
1. Landing page
2. About page
3. Features page
4. Login
5. Student registration
6. Faculty registration/request access

STUDENT:
7. Student dashboard
8. My profile
9. Academic records
10. Notes library
11. Timetable
12. Assignments
13. Attendance
14. Exams
15. Resume builder
16. Job discovery
17. Job tracker
18. Interview preparation
19. Skill gap analyzer
20. Coding platform
21. Daily puzzles
22. Leaderboard
23. Notifications
24. Settings

FACULTY:
25. Faculty dashboard
26. Student management
27. Notes upload
28. Assignment management
29. Submission review
30. Attendance management
31. Faculty timetable
32. Exam creation
33. Results management
34. Announcements

ADMIN:
35. Admin dashboard
36. User management
37. Faculty approval
38. Department management
39. Course management
40. Subject management
41. Timetable management
42. Job management
43. Puzzle management
44. Coding question management
45. Platform analytics
46. Audit logs

All pages must have consistent navigation, responsive design and appropriate authorization.

---

# 17. PROJECT STRUCTURE

Organize the application professionally.

Suggested structure:

career360/
  frontend/
    src/
      components/
      layouts/
      pages/
        public/
        student/
        faculty/
        admin/
      features/
        auth/
        academics/
        notes/
        attendance/
        assignments/
        timetable/
        career/
        resume/
        jobs/
        coding/
        puzzles/
        assessments/
        notifications/
      hooks/
      contexts/
      services/
      lib/
      types/
      utils/
      styles/

  supabase/
    migrations/
    seed.sql
    functions/

  docs/
    architecture.md
    database-schema.md
    setup-guide.md
    api-documentation.md

  .env.example
  README.md

Adjust this structure as appropriate.

---

# 18. QUALITY AND SECURITY REQUIREMENTS

The application must:
- Work on desktop, tablet and mobile.
- Have no broken navigation.
- Have no dead buttons.
- Validate all forms.
- Handle loading states.
- Handle errors properly.
- Display useful success messages.
- Use secure authentication.
- Enforce role-based authorization.
- Protect uploaded files.
- Prevent unauthorized downloads.
- Validate file types and sizes.
- Prevent SQL injection.
- Protect sensitive API credentials.
- Avoid exposing private student records.
- Include proper empty states.
- Include search and filtering.
- Have accessible controls.
- Avoid unnecessary performance-heavy animations.

Do not use hardcoded data as a replacement for required database functionality.

Seed demo data only for demonstration and label it appropriately.

---

# 19. DEVELOPMENT EXECUTION PLAN

Work in the following order.

PHASE 1:
- Inspect the development environment.
- Initialize the project.
- Create architecture.
- Create database schema.
- Configure authentication.
- Implement role-based routing.

PHASE 2:
- Build the futuristic design system.
- Build the landing page.
- Build the login and registration pages.
- Build student, faculty and admin layouts.

PHASE 3:
- Implement academic management.
- Implement faculty notes uploads.
- Implement timetable.
- Implement assignments.
- Implement attendance.

PHASE 4:
- Implement resume builder.
- Implement job discovery.
- Implement job tracker.
- Implement interview preparation.
- Implement skill gap analyzer.

PHASE 5:
- Implement coding platform.
- Implement daily puzzles.
- Implement assessments.
- Implement leaderboards.

PHASE 6:
- Implement notifications.
- Implement admin controls.
- Implement analytics.
- Add demo data.

PHASE 7:
- Test all major user journeys.
- Fix errors.
- Test authorization.
- Test mobile responsiveness.
- Write documentation.
- Prepare deployment instructions.

Do not stop after creating the folder structure or initial UI.

Continue implementing the actual functionality.

If you encounter missing API credentials, implement a working fallback and continue.

---

# 20. FINAL DELIVERABLES

I expect the following:

1. Complete frontend source code.
2. Complete backend implementation.
3. Complete database schema.
4. Database migrations.
5. Seed/demo data.
6. Authentication system.
7. Student portal.
8. Faculty portal.
9. Admin portal.
10. Resume generator.
11. Job management system.
12. Coding practice system.
13. Daily puzzle system.
14. Academic management system.
15. Timetable management.
16. Notes upload and download.
17. Notification system.
18. Responsive UI.
19. README.md.
20. Architecture documentation.
21. Database relationship documentation.
22. Environment variable example.
23. Local setup instructions.
24. Deployment instructions.
25. Testing instructions.

At the end, provide:

- Complete project architecture.
- Database ER diagram using Mermaid.
- Main application workflow.
- List of implemented features.
- List of integrations requiring external credentials.
- Exact commands to run the application.
- Exact deployment steps.
- Any known limitations.

## FINAL INSTRUCTION

Build CAREER360 as a premium, futuristic, production-minded college and career ecosystem.

The user experience must be beautiful, professional, intuitive and fast.

The design must consistently use a black background with neon red and neon green highlights.

The student, faculty and administrator portals must be connected to the same secure backend.

All major features must work.

Prioritize actual functionality, clean architecture, security and visual quality over unnecessary complexity.

Do not merely explain how to build it.

CREATE THE ACTUAL PROJECT FILES AND IMPLEMENT THE COMPLETE APPLICATION.