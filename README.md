# TalentMatch AI – AI-Powered Resume Screening and Candidate Job Matching System

TalentMatch AI is an AI-powered resume screening and candidate job matching application designed to help employers and recruiters evaluate multiple resumes against specific job requirements.

The system uses Large Language Models (LLMs) to extract structured information from job descriptions and resumes. It then applies rule-based matching, evidence classification, weighted scoring and candidate ranking to help recruiters identify candidates whose profiles align with the selected job.

The application provides an employer dashboard where recruiters can review candidate information, matching results, scores, rankings and original resumes.

**Important:** TalentMatch AI is a decision-support system. It does not automatically hire or reject candidates. Final recruitment decisions remain with the employer.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Objectives](#objectives)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Application Workflow](#application-workflow)
- [AI and Matching Methodology](#ai-and-matching-methodology)
- [Scoring Methodology](#scoring-methodology)
- [Installation and Setup](#installation-and-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [API Endpoints](#api-endpoints)
- [Supported Resume Formats](#supported-resume-formats)
- [Security and Responsible AI](#security-and-responsible-ai)
- [Testing](#testing)
- [Limitations](#limitations)
- [Future Enhancements](#future-enhancements)
- [Project Scope](#project-scope)
- [Author](#author)

---

## Project Overview

Traditional resume screening requires recruiters to manually read and compare candidate resumes with job descriptions. This process becomes time-consuming when an organisation receives applications from multiple candidates.

TalentMatch AI aims to simplify this process by automating the extraction and comparison of relevant candidate information.

The employer provides a job description, reviews the AI-extracted requirements and uploads multiple candidate resumes. The system extracts candidate information, compares it against the selected job criteria and generates match scores and rankings.

The results are presented through an interactive employer dashboard, allowing recruiters to review the AI-generated information and original resumes before making decisions.

---

## Objectives

The main objectives of TalentMatch AI are:

1. Automate the extraction of important job requirements from job descriptions.
2. Support uploading multiple PDF and DOCX resumes.
3. Extract candidate information such as skills, education, work experience, projects and certifications.
4. Compare candidate profiles against job requirements.
5. Identify matching, partially matching and unverified requirements.
6. Calculate candidate match scores using predefined scoring rules.
7. Rank candidates according to their calculated scores.
8. Provide an employer dashboard for reviewing screening results.
9. Allow recruiters to access original resumes for manual verification.
10. Reduce repetitive manual effort while maintaining human control over recruitment decisions.

---

## Key Features

### 1. Employer Authentication
- Employer login functionality.
- Password verification using bcryptjs.
- JWT-based authentication.
- Protected application API routes.

### 2. Job Description Extraction
- Enter or paste a job description.
- Extract job title and important requirements using Groq AI.
- Identify required skills and preferred skills.
- Extract education and experience requirements.
- Review extracted requirements before saving the job.

### 3. Multiple Resume Upload
- Upload multiple resumes in one screening session.
- Supports PDF and DOCX files.
- Supports selecting additional files in multiple rounds.
- Allows individual file removal before submission.
- Validates uploaded file types and sizes.

### 4. AI-Based Resume Information Extraction

Extracts relevant information such as:

- Candidate name.
- Professional summary.
- Technical skills.
- Professional skills.
- Educational qualifications.
- Work experience.
- Projects.
- Certifications.

The extracted information is organised into structured data for further processing.

### 5. Evidence-Based Job Matching

The system compares candidate information against the selected job requirements.

Evidence is classified into three categories:

| Evidence Status | Description |
|---|---|
| Evidence Found | The resume contains supporting evidence for the requirement. |
| Partial Evidence | The resume contains some related but incomplete evidence. |
| Needs Verification | The available information is insufficient to confirm the requirement. |

### 6. Match Score Calculation
- Calculates scores based on matching evidence.
- Uses predefined category weights.
- Excludes categories that are not applicable or cannot be reliably evaluated.
- Displays the contribution of different categories to the overall score.

### 7. Candidate Ranking
- Ranks candidates according to their calculated match scores.
- Displays candidate ranks and scores.
- Helps recruiters compare multiple candidate profiles.

### 8. Employer Dashboard
- Displays candidate screening results.
- Shows extracted candidate information.
- Displays matching and unverified requirements.
- Provides score breakdowns and rankings.
- Displays processing status.
- Provides access to original resumes.

### 9. Original Resume Preview
- Allows recruiters to inspect the original uploaded resume.
- Supports PDF and DOCX preview functionality.
- Helps recruiters verify AI-extracted information.

### 10. Error Handling
- Validates uploaded file formats.
- Handles unreadable or unsupported documents.
- Processes files individually.
- Reports unsuccessful processing without unnecessarily blocking other valid resumes.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | Building the interactive user interface |
| Tailwind CSS | Styling and responsive layouts |
| Vite | Frontend development server and build tool |
| JavaScript | Application logic and API communication |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime for backend processing |
| Express.js | Backend API development |
| MongoDB Atlas | Cloud database |
| Mongoose | MongoDB models and database operations |

### Artificial Intelligence

| Technology | Purpose |
|---|---|
| Groq API | Accessing Large Language Models for structured information extraction |
| GPT-OSS-20B | Model identifier used in the extraction implementation |
| Zod | Validating AI-generated structured output |

### Document Processing

| Library | Purpose |
|---|---|
| pdf-parse | Extracting text from PDF resumes |
| mammoth | Extracting text from DOCX resumes |
| Multer | Handling file uploads |

### Authentication and Security

| Library | Purpose |
|---|---|
| bcryptjs | Password hash verification |
| jsonwebtoken | JWT generation and verification |
| Helmet | HTTP security-related headers |
| CORS | Configuring cross-origin requests |
| express-rate-limit | Limiting repeated API requests |
| dotenv | Loading environment configuration |

---

## System Architecture

TalentMatch AI follows a frontend–backend architecture with an external AI service and a cloud database.

```text
                 EMPLOYER / RECRUITER
                          |
                          v
              REACT FRONTEND APPLICATION
                  React + Tailwind CSS
                          |
                          v
                  EXPRESS BACKEND
                    Node.js
                          |
              +-----------+-----------+
              |           |           |
              v           v           v
          JOB API     RESUME API   AUTH API
              |           |           |
              v           v           v
          GROQ AI      DOCUMENT     JWT
          EXTRACTION   PROCESSING   AUTHENTICATION
              |           |
              v           v
          JOB DATA    CANDIDATE DATA
              |           |
              +-----+-----+
                    |
                    v
              MATCHING ENGINE
                    |
                    v
               SCORING ENGINE
                    |
                    v
              RANKING ENGINE
                    |
                    v
              MONGODB ATLAS
                    |
                    v
             EMPLOYER DASHBOARD
```

### Architecture Explanation

1. The employer interacts with the React frontend.
2. The frontend sends requests to the Express backend.
3. The backend validates requests and manages application operations.
4. Job descriptions and extracted resume text are sent to Groq for structured information extraction.
5. The matching engine compares candidate information with job requirements.
6. The scoring engine calculates candidate match scores.
7. The ranking engine orders candidates according to their scores.
8. MongoDB Atlas stores and retrieves job and candidate information.
9. The frontend displays the results to the employer.

---

## Project Structure

The project is divided into two main folders: `backend` and `frontend`.

```text
AI-Resume-Screening/
│
├── backend/
│   │
│   ├── config/
│   │   └── database.js
│   │
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── models/
│   │   ├── Job.js
│   │   └── Candidate.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── jobRoutes.js
│   │   ├── resumeRoutes.js
│   │   └── candidateRoutes.js
│   │
│   ├── services/
│   │   ├── aiExtractor.js
│   │   ├── candidateExtractor.js
│   │   ├── resumeParser.js
│   │   ├── matchingEngine.js
│   │   ├── scoringEngine.js
│   │   └── rankingEngine.js
│   │
│   ├── uploads/
│   │   └── resumes/
│   │
│   ├── server.js
│   ├── package.json
│   └── .env (not included in GitHub)
│
├── frontend/
│   │
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── ...
│   │
│   ├── index.html
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

### Backend Folder Description

| Folder/File | Description |
|---|---|
| `config/` | Database configuration and connection management |
| `middleware/` | Authentication and request middleware |
| `models/` | MongoDB schemas for jobs and candidates |
| `routes/` | API routes for authentication, jobs, resumes and candidates |
| `services/` | AI extraction, resume parsing, matching, scoring and ranking logic |
| `uploads/resumes/` | Stores uploaded resume files |
| `server.js` | Main backend entry point |

### Frontend Folder Description

| File/Folder | Description |
|---|---|
| `src/` | React application source code |
| `App.jsx` | Main application interface and application interactions |
| `main.jsx` | React application entry point |
| `index.html` | Main HTML document |
| `package.json` | Frontend dependencies and scripts |

---

## Application Workflow

The application follows this sequence:

**Step 1 – Employer Login**

The employer logs into the application using the configured credentials.

**Step 2 – Enter Job Description**

The employer enters or pastes the job description for the position.

**Step 3 – Extract Job Requirements**

Groq AI identifies important job requirements, including skills, education and experience.

**Step 4 – Review Job Requirements**

The employer reviews and confirms the extracted requirements before saving the job.

**Step 5 – Upload Resumes**

The employer uploads multiple PDF or DOCX resumes for the selected job.

**Step 6 – Extract Resume Text**

The system uses PDF and DOCX parsing libraries to extract readable text from uploaded files.

**Step 7 – Extract Candidate Information**

Groq AI identifies candidate details, technical skills, education, work experience, projects and certifications.

**Step 8 – Match Candidate Profiles**

The matching engine compares extracted information against the confirmed job requirements.

**Step 9 – Calculate Match Scores**

The scoring engine calculates scores using evidence classifications and configured weights.

**Step 10 – Rank Candidates**

Candidates are ordered according to their calculated match scores.

**Step 11 – Review Results**

The employer views candidate details, matching evidence, scores, rankings and original resumes through the dashboard.

---

## AI and Matching Methodology

TalentMatch AI separates AI-based information extraction from rule-based candidate evaluation.

### AI-Based Extraction

The Groq API is used for two major tasks:

**Job Requirement Extraction**

Extracts structured information from job descriptions, such as:

- Job title.
- Required skills.
- Preferred skills.
- Minimum experience.
- Education requirements.
- Responsibilities.

**Candidate Information Extraction**

Extracts structured information from resume text, such as:

- Candidate name.
- Skills.
- Education.
- Work experience.
- Projects.
- Certifications.

### Rule-Based Matching

After extraction, the matching engine compares the candidate profile against the job requirements.

The system uses evidence classifications to communicate how well the available resume information supports each requirement.

The AI extraction component organises the information, while the matching engine applies the comparison rules.

This separation helps make candidate evaluation more consistent and explainable.

---

## Scoring Methodology

The scoring engine uses weighted categories to calculate candidate alignment with a job.

The configured default category weights are:

| Category | Weight |
|---|---:|
| Skills | 50% |
| Experience | 25% |
| Education | 15% |
| Preferred Skills | 10% |
| **Total** | **100%** |

### Evidence Points

| Evidence Status | Points |
|---|---:|
| Evidence Found | 1 |
| Partial Evidence | 0.5 |
| Needs Verification | 0 |

### Score Calculation

First, the evidence percentage for a category is calculated:

```text
Evidence Percentage =
(Total Evidence Points / Number of Evidence Items) × 100
```

Then the category contribution is calculated:

```text
Category Score =
(Evidence Percentage × Category Weight) / 100
```

The overall score uses the applicable categories and their configured weights.

Categories that are not applicable or do not have sufficient reliable evidence should not automatically be treated as negative scores.

For example, if a job description does not specify a minimum number of years of experience, the experience category should not be used to penalise an entry-level candidate.

**Note:** A match score represents alignment with the selected job requirements. It is not an absolute measurement of a candidate's ability, potential or future job performance.

---

## Installation and Setup

Follow these steps to run the project locally.

### Prerequisites

Install the following software:

- Node.js and npm.
- MongoDB Atlas account.
- Groq API account and API key.
- Visual Studio Code (recommended).
- Git (optional, for version control).

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Navigate to the project folder:

```bash
cd AI-Resume-Screening
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `backend` folder.

Add the environment variables required by the backend configuration:

```env
PORT=5000

GROQ_API_KEY=your_groq_api_key

EMPLOYER_USERNAME=your_employer_username
EMPLOYER_PASSWORD_HASH=your_bcrypt_password_hash

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=8h
```

Also configure the MongoDB Atlas connection variable using the exact name expected by `backend/config/database.js`.

**Important:** Never upload the `.env` file or real credentials to GitHub.

### 4. Start the Backend

From the backend directory:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

### 5. Install Frontend Dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### 6. Configure Frontend API URL

The frontend uses the `VITE_API_URL` environment variable, with a default backend address of:

```text
http://localhost:5000
```

If required, create a frontend `.env` file:

```env
VITE_API_URL=http://localhost:5000
```

### 7. Start the Frontend

From the frontend directory:

```bash
npm run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

The frontend and backend should both be running for the application to work correctly.

---

## API Endpoints

The application uses REST APIs for communication between the frontend and backend.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend root response |
| GET | `/api/health` | Check backend health |
| POST | `/api/auth/login` | Employer login |
| POST | `/api/jobs/extract` | Extract job requirements |
| POST | `/api/jobs` | Save confirmed job requirements |
| POST | `/api/resumes/upload` | Upload and process multiple resumes |
| GET | `/api/candidates/job/:jobId` | Retrieve candidates for a job |
| GET | `/api/candidates/:candidateId/resume` | Access an original resume |
| GET | `/api/dashboard/stats` | Retrieve dashboard statistics |
| GET | `/api/dashboard/history` | Retrieve screening history |

Protected endpoints require valid authentication where configured.

---

## Supported Resume Formats

| Format | Supported | Processing Library |
|---|---|---|
| PDF | Yes | pdf-parse |
| DOCX | Yes | mammoth |
| DOC | Not supported by the configured parser |
| TXT | Not supported by the configured upload workflow |

### Upload Limits

| Validation | Limit |
|---|---:|
| Maximum files per batch | 20 |
| Maximum file size per file | 10 MB |

Scanned PDFs that contain images rather than extractable text may not produce readable content through the current text-extraction workflow.

---

## Security and Responsible AI

TalentMatch AI is designed to support recruiters while keeping human decision-making central.

Important considerations include:

- Employer authentication using password hash verification and JWT.
- Protected API routes for application data.
- Request validation using Zod.
- File type and size validation.
- Security-related HTTP headers using Helmet.
- API rate limiting.
- No automatic hiring or rejection decisions.
- No use of sensitive personal characteristics as ranking criteria.
- Missing information should be flagged for verification rather than treated as confirmed absence.
- Original resumes should be reviewed by recruiters before decisions.
- Resume content must be treated as untrusted input.

Uploaded resumes may contain personal information. Appropriate access controls, retention rules and deletion procedures should be followed when using the application with real candidate data.

---

## Testing

The application was tested during development using sample job descriptions and PDF/DOCX resumes.

The following areas were covered:

- Backend startup and API availability.
- MongoDB Atlas connectivity.
- Groq API connectivity.
- Job requirement extraction.
- Employer login and protected API access.
- PDF text extraction.
- DOCX text extraction.
- Multiple resume upload.
- Candidate information extraction.
- Candidate matching and scoring.
- Candidate results display.
- Original resume preview.

A recorded batch-upload test processed two resumes successfully: one PDF and one DOCX, with no failed files.

Further evaluation should include manually verified reference data to measure extraction accuracy, matching quality, ranking consistency and processing performance.

---

## Limitations

The current application is a Proof of Concept and has some limitations:

1. AI-generated information may occasionally be incomplete or incorrect.
2. Resume formatting can affect text extraction.
3. Scanned documents may require OCR support.
4. Matching accuracy depends on the quality of the extracted requirements and comparison rules.
5. Different descriptions of equivalent skills may require additional matching logic.
6. Match scores depend on the configured weights and job requirements.
7. External AI service availability, latency and usage costs may affect processing.
8. The application is not intended as a complete enterprise recruitment platform.
9. Quantitative extraction and ranking accuracy require further controlled evaluation.

---

## Future Enhancements

Potential improvements include:

- OCR support for scanned PDF resumes.
- Improved recognition of skill synonyms and equivalent qualifications.
- More advanced grouped and alternative skill matching.
- Additional configurable scoring criteria.
- Larger-scale extraction and ranking evaluation.
- Improved reporting and export functionality.
- Stronger production-grade file storage and retention management.
- Enhanced security and privacy testing.
- Integration with Applicant Tracking Systems (ATS).
- Deployment to a cloud hosting environment.

These are possible future improvements and are not all included in the current implementation.

---

## Project Scope

### Included in the Current PoC

- Employer login.
- Job description input.
- AI-based job requirement extraction.
- Employer review of requirements.
- Multiple PDF and DOCX resume upload.
- Resume text extraction.
- AI-based candidate information extraction.
- Job requirement matching.
- Evidence classification.
- Weighted match scoring.
- Candidate ranking.
- Employer dashboard.
- Original resume review.
- Basic error handling.

### Outside the Initial PoC Scope

- Automatic candidate hiring or rejection.
- Candidate registration and profile management.
- ATS integration.
- Automated interview scheduling.
- Background verification.
- Prediction of future employee performance.
- Large-scale enterprise deployment.

---

## Author

**Project Name:** TalentMatch AI

**Project Type:** AI-Based Resume Screening and Candidate Job Matching System

**Project Category:** Artificial Intelligence / Machine Learning / Web Application

**Technology Domains:** React.js, Node.js, Express.js, MongoDB Atlas, Groq API and Natural Language Processing.

---

## Acknowledgements

This project was developed as a Proof of Concept to demonstrate how Artificial Intelligence and rule-based matching can assist recruiters in the resume screening process.

The project combines document processing, structured information extraction, backend development, database management and candidate matching into a single employer-facing application.

**TalentMatch AI – Making Resume Screening More Structured, Explainable and Efficient.**
