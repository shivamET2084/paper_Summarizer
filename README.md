# 🧠 Research-Paper-Summarizer

### Turn Dense Academic PDFs Into Actionable Research Solutions

**AI-Powered Research Understanding, Drawback Detection, Discovery & Collaboration Platform**

🏛️ **REVA University** · *School of CSE (AIML/AIDS)* · **AI for Smart Campus · Project M31**

\<div align="center">





\


🌐 [**Live Demo**](https://research-paper-summarizer-nine.vercel.app/) · 📂 [**GitHub Repository**](https://github.com/shivamRider-create/paper_Summarizer)
\</div>

---

## 💡 Why ResearchFlow AI?

Traditional research summarizers mainly paraphrase abstracts and conclusions. ResearchFlow AI aims to go further.

It analyzes academic research papers to identify technical limitations, methodological drawbacks, computational constraints, potential biases and research opportunities.

It then uses Gemini-powered analysis to suggest actionable architectural improvements, potential solutions and relevant benchmark datasets.

**Our goal:** Transform academic research from passive reading into actionable research development.

---

## ⚡ Core Workflows

|  #  | Module                          | Key Features                                                                                                                                   |
| :-: | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
|  01 | 📊 Dashboard                    | Interactive 3D research analysis pipeline, research KPIs, domain filters, severity filters and limitation-to-solution highlights.              |
|  02 | 📚 Paper Library & Analysis     | Research paper management, reading time, methodology classification, reproducibility score, structured summaries, AI Q&A and citation exports. |
|  03 | 📄 Upload & Analyze             | Drag-and-drop PDF upload, `%PDF-` magic-byte validation and a four-step extraction and solution-mapping pipeline.                              |
|  04 | 🔍 Limitation & Solution Finder | Gemini-powered drawback analysis, severity classification and actionable architecture and dataset recommendations.                             |
|  05 | 🤝 Collaborator Match           | Consent-based REVA student matching, research-interest similarity, matching explanations and collaborative squad notes.                        |

---

## 🏗️ System Architecture

ResearchFlow AI follows a modular architecture connecting PDF processing, NLP, generative AI, semantic similarity and secure data storage.

```mermaid
flowchart LR
    A["📄 Academic PDF Upload"] -->|"PDF Validation"| B["⚙️ PyMuPDF Layout Parser"]

    B -->|"Clean and Chunk Text"| C["🧠 KeyBERT MMR and Metrics"]

    C --> D["🔍 Gemini Drawback Audit"]

    D -->|"High / Medium / Low"| E["💡 Actionable Stack and Dataset Fix"]

    C -->|"Cosine Similarity"| F["🤝 Opt-In REVA Collaborators"]

    E --> G[("🗄️ Supabase PostgreSQL + RLS")]
    F --> G

    G -->|"Fallback Handling"| H["🖥️ Next.js 15 Interactive UI"]
```

### Architecture Components

| Component      | Technology          | Responsibility                        |
| -------------- | ------------------- | ------------------------------------- |
| Frontend       | Next.js 15          | Interactive research dashboard        |
| Programming    | TypeScript          | Type-safe application development     |
| Styling        | Tailwind CSS        | Responsive interface                  |
| AI Engine      | Google Gemini       | Research analysis and recommendations |
| PDF Processing | PyMuPDF             | PDF text and metadata extraction      |
| NLP            | KeyBERT             | Keyword extraction                    |
| Database       | Supabase PostgreSQL | Persistent research data              |
| Security       | Supabase RLS        | User-level data protection            |
| Similarity     | Cosine Similarity   | Research and collaborator matching    |
| Deployment     | Vercel              | Web application hosting               |

---

## 🧠 AI-Powered Research Intelligence

### 1. Research Paper Understanding

- Extract paper titles, authors and metadata.
- Generate structured research summaries.
- Understand research objectives and methodology.
- Extract experiments, results and conclusions.
- Identify limitations and technical drawbacks.

### 2. Drawback Detection and Solution Mapping

ResearchFlow AI classifies identified limitations into three severity levels:

| Severity  | Meaning                                          |
| --------- | ------------------------------------------------ |
| 🔴 High   | Critical technical or methodological limitations |
| 🟡 Medium | Significant improvement opportunities            |
| 🟢 Low    | Minor limitations and optimization opportunities |

For each identified limitation, the system aims to recommend:

- Potential architectural improvements.
- Alternative technical approaches.
- Relevant benchmark datasets.
- Possible future research directions.

### 3. Research Discovery

- Extract important research keywords.
- Identify emerging research themes.
- Discover related research papers.
- Explore potential research gaps.
- Recommend research topics.

### 4. Research Collaboration

- Student research profiles.
- Academic skills and interests.
- Consent-based collaborator discovery.
- Semantic similarity matching.
- Matching explanations.
- Collaborative research team formation.

---

## 🔐 Security and Data Protection

ResearchFlow AI uses Supabase security features to protect research documents and student information.

- Supabase PostgreSQL for structured data.
- Row Level Security (RLS) for database access control.
- Consent-gated collaborator discovery.
- Secure document access.
- Environment-based API credentials.
- Server-side Gemini API integration.
- No privileged credentials exposed in frontend code.

**Privacy principle:** Student collaboration profiles should only participate in matching when the student has explicitly granted consent.

---

## 🛠️ Technology Stack

**Frontend**

- Next.js 15
- React
- TypeScript
- Tailwind CSS

**Artificial Intelligence**

- Google Gemini API
- Natural Language Processing
- KeyBERT
- Semantic Similarity
- Recommendation Systems

**Document Processing**

- Python
- PyMuPDF
- PDF Validation
- Text Extraction and Chunking

**Database and Backend Services**

- Supabase
- PostgreSQL
- Supabase Authentication
- Supabase Storage
- Row Level Security

**Development and Deployment**

- Visual Studio Code
- Google AI Studio
- Git
- GitHub
- Vercel

---

## 📂 Project Structure

The application is organized around the following logical modules. The exact generated source structure may evolve during implementation.

```text
ResearchFlow-AI/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   └── public/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── services/
│   │   ├── core/
│   │   └── main.py
│   └── tests/
│
├── pdf-processing/
│
├── research-engine/
│
├── database/
│   ├── migrations/
│   └── schema/
│
├── docs/
│
├── tests/
│
├── .env.example
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Python
- Git
- Supabase account
- Google Gemini API access

### 1. Clone the Repository

```bash
git clone https://github.com/shivutengali61-crypto/researchflow-ai.git

cd researchflow-ai
```

### 2. Configure Environment Variables

Create environment configuration files according to the frontend and backend setup.

Required credentials may include:

```env
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
GEMINI_API_KEY=
```

**Security:** Keep secret keys exclusively in trusted server-side environments. Never commit real credentials to GitHub.

### 3. Install Dependencies

Install the frontend and backend dependencies using the package manifests provided in their respective directories.

### 4. Configure Supabase

1. Create a Supabase project.
2. Configure PostgreSQL tables.
3. Enable Row Level Security.
4. Configure authentication.
5. Create private research document storage.
6. Apply database migrations and security policies.

### 5. Run the Application

Follow the frontend and backend run commands documented in their respective project directories.

---

## 🧪 Development and Testing

\<details> \<summary>\<strong>Testing Overview\</strong>\</summary>

The project notes report the following test status:

| Metric             | Result |
| ------------------ | -----: |
| Tests passed       |     19 |
| Tests failed       |      0 |
| Total tests        |     19 |
| Reported pass rate |   100% |

\</details>

### Important Testing Areas

- PDF upload validation.
- PDF text extraction.
- Metadata processing.
- AI response handling.
- Limitation classification.
- Research similarity calculations.
- Collaborator consent verification.
- Database access policies.
- Error handling and fallback behavior.

*Test results should be updated whenever the test suite changes.*

---

## 👥 Team M31 – Individual Contributions

**University:** REVA University
**Project:** Research Paper Summarizer
**Team:** M31 – Tech Team

| Team Member        | Responsibility      |
| ------------------ | ------------------- |
| Shivakumar         | Backend Development |
| Shivam Vishwakarma | Frontend and UI     |
| Vamshi Krishna M V | Team Development    |
| Dhanush T R        | Team Development    |
| Dobariya Vansh     | Team Development    |

All team members are expected to contribute actual code, test their modules and understand the overall system architecture.

---

## 🎯 Project Objectives

1. Simplify academic research paper understanding.
2. Identify research limitations and technical drawbacks.
3. Recommend actionable research solutions.
4. Discover meaningful research topics.
5. Enable semantic research paper discovery.
6. Connect students with similar research interests.
7. Encourage undergraduate research and collaboration.

---

## 🔮 Future Enhancements

- Multi-paper comparative research intelligence.
- Advanced research gap detection.
- Research trend visualization.
- Improved recommendation algorithms.
- Research team workspace.
- Exportable academic reports.
- Advanced semantic paper retrieval.
- Research progress tracking.

---

## 🎓 Academic Information

**Project Name:** Research Paper Summarizer
**Platform Name:** ResearchFlow AI
**Project ID:** 
**University:** REVA University
**School:** CSE (AIML/AIDS)
**Category:** Research and Innovation
**Theme:** AI for Smart Campus
**Team:**  – Tech Team

---

\<div align="center">

### 🧠 ResearchFlow AI

**Read Smarter. Discover Better. Research Together.**

Built with ❤️ by Team Tech

🏛️ REVA University

\</div>
