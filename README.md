# Research-Paper-Summarizer

<div align="center">

### Turn Dense Academic PDFs Into Actionable Research Solutions

**AI-powered research understanding, drawback detection, discovery, and collaboration**

[Live Demo](https://research-paper-summarizer-nine.vercel.app/) · [GitHub Repository](https://github.com/shivamRider-create/paper_Summarizer)

**REVA University** · School of CSE (AIML/AIDS) · AI for Smart Campus · Project M31

</div>

---

## Overview

Research-Paper-Summarizer converts academic PDFs into structured research insights. The application helps users upload papers, extract text, generate summaries, identify technical drawbacks, explore solutions and datasets, ask questions, and export citations.

The project is built with Next.js, React, TypeScript, Google Gemini, Supabase, Firebase, Tailwind CSS, and PDF text extraction services.

## Key Features

- **PDF Upload and Validation:** Accept PDF documents and validate them by file metadata and PDF content.
- **Paper Text Extraction:** Extract readable text for processing and analysis.
- **AI Summaries:** Generate structured summaries, including key findings and research context.
- **Drawback Analysis:** Classify research limitations by severity and identify possible improvements.
- **Solution Mapping:** Recommend potential architectural changes, approaches, and benchmark datasets.
- **AI Question Answering:** Ask questions about an uploaded or selected paper.
- **Citation Export:** Export references in supported citation formats.
- **Research Discovery:** Explore related topics and research directions.
- **Collaborator Discovery:** Match users with similar research interests.

## Application Workflows

| Workflow | Description |
| --- | --- |
| Dashboard | Explore research metrics, domains, severity filters, and analysis summaries. |
| Paper Library | View saved papers, metadata, methodology, readability, summaries, and citations. |
| Upload and Analyze | Upload a PDF and run it through extraction and AI analysis. |
| Limitation Finder | Identify limitations and map them to actionable recommendations. |
| AI Q&A | Ask context-aware questions about the selected research paper. |
| Collaboration | Find and organize work with students who share relevant research interests. |

## System Architecture

```mermaid
flowchart LR
    A[Academic PDF] --> B[PDF Validation]
    B --> C[Text Extraction]
    C --> D[Paper Analysis Engine]
    D --> E[Google Gemini]
    E --> F[Summaries and Drawbacks]
    D --> G[Research Discovery]
    G --> H[Collaborator Matching]
    F --> I[Next.js Interface]
    H --> I
    I --> J[Supabase or Firebase]
```

### Core Components

| Component | Technology | Responsibility |
| --- | --- | --- |
| Frontend | Next.js 15 and React 19 | Application interface and workflows |
| Language | TypeScript | Type-safe application code |
| Styling | Tailwind CSS | Responsive UI design |
| AI | Google Gemini | Summaries, Q&A, and drawback analysis |
| PDF Processing | `unpdf` and server utilities | PDF parsing and text extraction |
| Database | Supabase and PostgreSQL | Structured application data |
| Authentication and Storage | Supabase and Firebase | Identity and data services |
| Security | Supabase RLS and server-side environment variables | Access control and credential protection |
| Deployment | Vercel | Web application hosting |

## AI-Powered Features

### Research Understanding

- Extract and organize paper metadata.
- Generate structured summaries.
- Identify objectives, methods, results, and conclusions.
- Explain technical concepts in accessible language.

### Drawback Detection

Limitations can be classified by severity:

| Severity | Meaning |
| --- | --- |
| High | Critical technical or methodological issue |
| Medium | Significant opportunity for improvement |
| Low | Minor limitation or optimization opportunity |

Each identified drawback can be paired with:

- An alternative architectural or technical approach.
- A possible implementation strategy.
- A relevant benchmark dataset or evaluation resource.
- A future research direction.

### Research Q&A

The Q&A workflow answers questions using the extracted paper context and AI-generated analysis.

### Discovery and Collaboration

- Semantic research-topic matching.
- Consent-based collaborator discovery.
- Shared-interest explanations.
- Collaborative research-team organization.

## Security and Privacy

- Keep API keys and server secrets outside client-side code.
- Use environment variables for provider credentials.
- Apply Supabase Row Level Security to database tables.
- Restrict access to private or uploaded documents.
- Use consent-based collaborator matching.
- Replace example credentials before deploying.

Do not commit real API keys, database passwords, service-account credentials, or private environment files.

## Technology Stack

**Frontend**

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Lucide React

**AI and Document Processing**

- Google Gemini API
- PDF text extraction with `unpdf`
- Natural-language research analysis

**Data and Authentication**

- Supabase
- PostgreSQL
- Firebase
- Supabase Row Level Security

**Development and Deployment**

- npm or Bun
- ESLint
- Git and GitHub
- Vercel

## Project Structure

```text
.
├── app/
│   ├── api/
│   │   ├── ai/
│   │   │   ├── drawbacks/
│   │   │   ├── qa/
│   │   │   └── summarize/
│   │   └── pdf/extract/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
├── hooks/
├── lib/
├── .env.example
├── firestore.rules
├── package.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm or Bun
- Git
- A Google Gemini API key
- Optional Supabase or Firebase configuration

### 1. Clone the Repository

```bash
git clone https://github.com/shivamRider-create/paper_Summarizer.git
cd paper_Summarizer
```

### 2. Install Dependencies

Using npm:

```bash
npm install
```

Using Bun:

```bash
bun install
```

### 3. Configure Environment Variables

Create a local environment file:

```bash
cp .env.example .env.local
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Then add the required values:

```env
GEMINI_API_KEY="your-gemini-api-key"
NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
```

For local PostgreSQL development, the example file also provides PostgreSQL settings.

### 4. Start the Development Server

Using npm:

```bash
npm run dev
```

Using Bun:

```bash
bun run dev
```

Open `http://localhost:3000`.

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

## Testing

Run the lint check:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

The repository includes test modules for research-engine behavior, Supabase data mapping, and workflow preview logic.

## Team M31

| Team Member | Responsibility |
| --- | --- |
| Shivakumar | Backend Development |
| Shivam Vishwakarma | Frontend and UI |
| Vamshi Krishna M V | Team Development |
| Dhanush T R | Team Development |
| Dobariya Vansh | Team Development |

## Project Information

- **University:** REVA University
- **School:** School of CSE (AIML/AIDS)
- **Theme:** AI for Smart Campus
- **Project:** Research-Paper-Summarizer
- **Platform Name:** ResearchFlow AI
- **Team:** M31 – Tech Team

## Future Enhancements

- Multi-paper comparative analysis
- Advanced research-gap detection
- Research trend visualization
- Improved recommendation algorithms
- Shared research team workspaces
- Exportable academic reports
- Advanced semantic paper retrieval
- Research progress tracking

---

<div align="center">

**Read smarter. Discover better. Research together.**

Built by Team M31 at REVA University.

</div>
