
# 🎓 Smart CareerPath

### Design and Development of a Web-Based Personalized Internship Readiness and Career Guidance System for IT Undergraduates Using Skill-Gap Analysis and Rule-Based Internship Matching

**Institution:** University of Ruhuna, Sri Lanka  
**Project Type:** Undergraduate Group Project  
**Status:** In Progress

## 📌 Project Overview

Smart CareerPath is a web-based platform being developed to support IT undergraduates in preparing for industry internships and making informed career decisions.

The system aims to identify students' technical skills, analyze skill gaps, match students with suitable internship opportunities using rule-based logic, and recommend personalized career development pathways.

## 🎯 Project Objectives

- Improve internship readiness among IT undergraduates.
- Identify students' technical skill gaps.
- Provide rule-based internship matching.
- Recommend personalized learning resources.
- Support career goal planning.
- Help students track learning progress.

## ✨ Planned Features

- Student registration and authentication
- Student profile management
- Technical skills management
- Career goal selection
- Rule-based internship matching
- Skill-gap analysis
- Internship management
- Personalized learning roadmaps
- Learning resources
- Progress tracking and achievement badges

**Note:** Features are being implemented progressively according to the approved project requirements.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite |
| UI Development | HTML, CSS |
| Database-related tooling | Supabase |
| Testing configuration | Playwright |
| Version Control | Git, GitHub |
| Project Management | Jira, Agile/Scrum |
| System Design | UML, ER Diagrams |
| Documentation | SRS |

Supabase-related SQL and Playwright configuration files are present in the repository. Their implementation and testing status should be verified before describing them as completed functionality.


## 📸 Application Screenshots

### Student Registration Page

The student registration interface of Smart CareerPath, developed using React and Vite.

![Smart CareerPath Student Registration](docs/screenshots/smart-careerpath-registration.png)


## 📁 Repository Structure

- `src/` — Application source code
- `public/` — Public assets
- `tests/` — Testing directory
- `package.json` — Project dependencies and scripts
- `vite.config.js` — Vite configuration
- `playwright.config.js` — Playwright configuration
- `supabase_schema_check.sql` — Supabase-related SQL

## 📄 Project Documentation

Development planning includes:

- Software Requirements Specification (SRS)
- Functional and non-functional requirements
- UML use case and activity diagrams
- Entity Relationship Diagram
- Acceptance criteria
- Requirements traceability

## 👥 Team Collaboration

Smart CareerPath is developed collaboratively by undergraduate students from the University of Ruhuna.

The team uses GitHub for source code management and Jira for Agile project planning, sprint management, and task tracking.

## 🚧 Project Status

The project is currently under development.



## 🚀 Getting Started

### Prerequisites

Install the following tools:

- Node.js (a version compatible with the project)
- npm
- Git
- Visual Studio Code or another code editor

### 1. Clone the Repository

```bash
git clone https://github.com/Darshika2027/-Smart-CareerPath.git
```

### 2. Navigate to the Project Folder

```bash
cd ./-Smart-CareerPath
```

### 3. Install Dependencies

```bash
npm ci
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### 5. Build the Application

```bash
npm run build
```

### 6. Run Code Quality Checks

```bash
npm run lint
```

### 7. End-to-End Testing

The project includes a Playwright testing setup.

To install the required browser binaries:

```bash
npx playwright install
```

To run the configured tests:

```bash
npm run test:e2e
```

Test execution may require additional configuration.

### Database Configuration

The project includes Supabase-related dependencies and SQL files.

Some features may require environment-specific Supabase configuration. Obtain the required setup details from the project maintainers.

Never commit passwords, private API keys, or other sensitive credentials.

### Project Status

Smart CareerPath is currently under development.
Some features and tests may still be incomplete.
ted after completing the approved project requirements, based on stakeholder feedback and system evaluation.
