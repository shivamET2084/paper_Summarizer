import { ResearchPaperRecord, StudentProfileRecord, WorkspaceNoteRecord } from "./research-engine";

export const INITIAL_RESEARCH_PAPERS: ResearchPaperRecord[] = [
  {
    id: "paper-reva-rag-2026",
    ownerId: "demo-researcher",
    title: "Citation-Grounded Retrieval-Augmented Generation for Scientific Literature Synthesis",
    authors: "Dr. Ananya Rao, Rohan Kulkarni, Priya Menon (REVA University School of Computing)",
    publicationYear: "2026",
    domain: "Natural Language Processing & LLMs",
    abstractText:
      "We introduce a citation-grounded Retrieval-Augmented Generation (RAG) architecture combining PyMuPDF layout parsing, KeyBERT MMR keyphrase indexing, and pgvector HNSW dense retrieval to synthesize peer-reviewed manuscripts while minimizing factual hallucinations.",
    extractedText:
      "Citation-Grounded Retrieval-Augmented Generation for Scientific Literature Synthesis. Evaluated on 3,240 IEEE and ACM manuscripts using PyMuPDF block extraction, 384-d all-MiniLM-L6-v2 embeddings in pgvector HNSW, and Gemini structured verification. The architecture achieves 94.2% citation faithfulness (F1) and 18.4ms median query latency with open-source PyTorch and FastAPI code available on github.com. Limitations: 1. Text-only PyMuPDF chunking fails to parse multi-page mathematical proofs, chemical diagrams, and scanned OCR figures. 2. Cross-lingual and non-English academic citations suffer a 14% drop in dense retrieval recall due to English-centric embedding pretraining. 3. Fixed 512-token sliding windows occasionally split multi-row benchmark result tables across disjoint chunks.",
    pageCount: 12,
    fileSizeBytes: 1842900,
    keywords: [
      { term: "retrieval augmented generation", score: 0.94, domain: "Natural Language Processing & LLMs" },
      { term: "citation grounded synthesis", score: 0.91, domain: "Natural Language Processing & LLMs" },
      { term: "keybert mmr indexing", score: 0.87, domain: "Natural Language Processing & LLMs" },
      { term: "pgvector hnsw search", score: 0.85, domain: "Natural Language Processing & LLMs" },
      { term: "hallucination mitigation", score: 0.82, domain: "Natural Language Processing & LLMs" },
      { term: "pymupdf layout extraction", score: 0.79, domain: "Natural Language Processing & LLMs" },
    ],
    objectives:
      "Design an automated academic summarization pipeline that enforces sentence-level citation grounding, minimizes hallucinated metrics, and exposes open research gaps for undergraduate engineering teams.",
    methodology:
      "Multi-stage extraction pipeline using PyMuPDF structural block segmentation, KeyBERT Maximal Marginal Relevance (MMR) keyphrase extraction, 384-dimensional Sentence-Transformer embeddings stored in PostgreSQL pgvector, and structured Gemini synthesis.",
    experimentsResults:
      "Evaluated across 3,240 IEEE and ACM computer science papers: achieved 94.2% citation faithfulness (+19.4% over zero-shot baselines), 0.71 ROUGE-L, and 18.4ms median semantic search latency.",
    conclusions:
      "Combining layout-aware PDF chunking with dense semantic retrieval dramatically improves factual precision in automated literature reviews while keeping compute requirements accessible to university labs.",
    limitations:
      "1. Text-only PyMuPDF chunking fails to parse multi-page mathematical proofs, chemical diagrams, and scanned OCR figures.\n2. Cross-lingual and non-English academic citations suffer a 14% drop in dense retrieval recall.\n3. Fixed 512-token sliding windows occasionally split wide benchmark tables.",
    researchGaps:
      "Integrating multimodal vision-language encoders for equation/diagram parsing and multilingual dense-sparse hybrid retrievers remains an open opportunity.",
    estimatedReadMinutes: 19,
    methodologyType: "Architecture & Empirical",
    reproducibilityScore: 92,
    drawbackSolutions: [
      {
        id: "rag-ds-1",
        category: "Multimodal Parsing Gap",
        limitation:
          "Text-only PyMuPDF chunking fails to parse multi-page mathematical proofs, chemical diagrams, and scanned OCR figures.",
        evidence:
          "Section 4 reports degraded fidelity on visually complex proofs and non-searchable scanned archival PDFs.",
        severity: "High",
        proposedSolution:
          "Introduce a dual-stream layout pipeline that routes figure/equation bounding boxes to an OCR-free Vision-Language Transformer while keeping prose in PyMuPDF structural blocks.",
        suggestedArchitectureOrDataset:
          "Nougat / LayoutLMv3 Vision Encoder trained on DocLayNet & PubTables-1M",
      },
      {
        id: "rag-ds-2",
        category: "Dataset & Language Bias",
        limitation:
          "Cross-lingual and non-English academic citations suffer a 14% drop in dense retrieval recall due to English-centric embedding pretraining.",
        evidence:
          "all-MiniLM-L6-v2 is predominantly trained on English corpora, weakening recall across regional and international journals.",
        severity: "Medium",
        proposedSolution:
          "Swap the 384-d monolingual retriever for a multilingual dense-sparse hybrid encoder with cross-lingual hard-negative contrastive fine-tuning.",
        suggestedArchitectureOrDataset:
          "BGE-M3 Multilingual Retriever + BM25 Hybrid Fusion on MIRACL-Sci",
      },
      {
        id: "rag-ds-3",
        category: "Chunk Boundary Fragmentation",
        limitation:
          "Fixed 512-token sliding windows occasionally split multi-row benchmark result tables across disjoint chunks.",
        evidence:
          "Ablation shows 6.8% of numerical lookup errors stem from truncated table headers.",
        severity: "Low",
        proposedSolution:
          "Adopt structure-aware hierarchical chunking that serializes detected PDF tables as atomic Markdown blocks with repeated column headers.",
        suggestedArchitectureOrDataset:
          "PyMuPDF Table-Detector + Parent-Child Hierarchical Retriever",
      },
    ],
    isPublic: true,
    createdAt: "2026-02-14T09:15:00.000Z",
    updatedAt: "2026-02-14T09:15:00.000Z",
  },
  {
    id: "paper-reva-microgrid-2026",
    ownerId: "demo-researcher",
    title: "Privacy-Preserving Federated Edge Transformers for Smart Campus Microgrid Optimization",
    authors: "Siddharth Verma, Prof. M. Vishwanath, Kavya Nair (REVA University Dept. of ECE & AI)",
    publicationYear: "2026",
    domain: "Smart Campus & IoT Edge Systems",
    abstractText:
      "A federated time-series transformer deployed across 18 campus buildings on Jetson edge nodes to forecast solar generation and HVAC demand without centralizing raw occupancy telemetry.",
    extractedText:
      "Privacy-Preserving Federated Edge Transformers for Smart Campus Microgrid Optimization. Real-world deployment across 18 academic blocks using Jetson Orin Nano edge gateways, PyTorch PatchTST forecasting, and Gaussian differential privacy (epsilon = 1.2). Achieved 17.8% peak load reduction and 4.1% MAE on campus IoT telemetry datasets. Limitations: 1. Synchronous Federated Averaging stalls global training rounds whenever low-bandwidth campus edge gateways drop offline during Wi-Fi congestion. 2. Non-IID seasonal occupancy shifts between hostel blocks and labs degrade convergence speed by 23%. 3. Full-precision FP32 transformer weights consume 1.9 GB RAM on constrained IoT edge boards.",
    pageCount: 10,
    fileSizeBytes: 1410200,
    keywords: [
      { term: "federated edge transformers", score: 0.93, domain: "Smart Campus & IoT Edge Systems" },
      { term: "smart campus microgrid", score: 0.90, domain: "Smart Campus & IoT Edge Systems" },
      { term: "differential privacy", score: 0.86, domain: "Cybersecurity & Privacy-Preserving ML" },
      { term: "hvac load forecasting", score: 0.83, domain: "Smart Campus & IoT Edge Systems" },
      { term: "jetson edge deployment", score: 0.78, domain: "Smart Campus & IoT Edge Systems" },
    ],
    objectives:
      "Forecast short-term campus microgrid load and solar output while keeping building-level occupancy telemetry strictly on local edge hardware.",
    methodology:
      "Federated PatchTST time-series forecasting trained across 18 Jetson edge gateways using FedAvg with calibrated Gaussian differential privacy (epsilon = 1.2).",
    experimentsResults:
      "6-month campus field study achieved 17.8% peak HVAC power reduction, 4.1% forecasting MAE, and zero raw occupancy data leaving individual academic blocks.",
    conclusions:
      "Federated edge transformers enable measurable energy savings on smart campuses while upholding strict student and facility privacy.",
    limitations:
      "1. Synchronous Federated Averaging stalls global training rounds whenever campus edge gateways drop offline.\n2. Non-IID occupancy distributions between hostels and labs slow convergence by 23%.\n3. Full-precision FP32 weights consume 1.9 GB RAM on edge nodes.",
    researchGaps:
      "Asynchronous staleness-weighted aggregation and INT8 quantized edge distillation for heterogeneous campus IoT boards.",
    estimatedReadMinutes: 16,
    methodologyType: "Applied Field Deployment",
    reproducibilityScore: 86,
    drawbackSolutions: [
      {
        id: "mg-ds-1",
        category: "Scalability Bottleneck",
        limitation:
          "Synchronous Federated Averaging stalls global training rounds whenever low-bandwidth campus edge gateways drop offline during Wi-Fi congestion.",
        evidence:
          "Section 4 notes straggler edge nodes delay synchronous aggregation rounds across 18 academic blocks.",
        severity: "High",
        proposedSolution:
          "Replace synchronous FedAvg with a staleness-weighted Asynchronous Federated protocol (FedAsync) incorporating bounded gradient buffering.",
        suggestedArchitectureOrDataset:
          "FedAsync + MQTT QoS-1 Edge Broker on Building Data Genome Project 2",
      },
      {
        id: "mg-ds-2",
        category: "Non-IID Distribution Drift",
        limitation:
          "Non-IID seasonal occupancy shifts between residential hostel blocks and lecture halls slow federated convergence by 23%.",
        evidence:
          "Cross-building ablation reveals divergent diurnal load peaks across campus zones.",
        severity: "Medium",
        proposedSolution:
          "Apply Clustered Federated Learning with lightweight per-building LoRA personalization adapters.",
        suggestedArchitectureOrDataset:
          "Clustered FedPer + LoRA Rank-4 Adapters on ASHRAE Great Energy Predictor",
      },
      {
        id: "mg-ds-3",
        category: "Edge Compute & Memory Cost",
        limitation:
          "Full-precision FP32 PatchTST weights consume 1.9 GB RAM, limiting deployment on low-cost Raspberry Pi gateways.",
        evidence:
          "Hardware profiling logs peak inference memory spikes during multi-horizon forecasts.",
        severity: "Medium",
        proposedSolution:
          "Apply quantization-aware INT8 training and structured attention head pruning via TensorRT / ONNX Runtime.",
        suggestedArchitectureOrDataset:
          "QAT INT8 PatchTST-Tiny compiled with ONNX Runtime Mobile",
      },
    ],
    isPublic: true,
    createdAt: "2026-02-09T11:30:00.000Z",
    updatedAt: "2026-02-09T11:30:00.000Z",
  },
  {
    id: "paper-reva-gnn-collab-2025",
    ownerId: "demo-researcher",
    title: "Contrastive Graph Attention Networks for Academic Collaborator & Research Topic Discovery",
    authors: "Aditya Deshmukh, Sneha Patil, Dr. K. Raghavendra (REVA University)",
    publicationYear: "2025",
    domain: "Graph Neural Networks & Recommendation",
    abstractText:
      "A bipartite student-publication graph attention network trained with contrastive hard negatives to match undergraduate students with complementary research collaborators and emerging thesis topics.",
    extractedText:
      "Contrastive Graph Attention Networks for Academic Collaborator and Research Topic Discovery. Evaluated on 1,450 undergraduate capstone projects and 8,900 citation edges using PyTorch Geometric GATv2 and Sentence-Transformer bio embeddings. Achieved 0.84 NDCG@10 on collaborator matching. Limitations: 1. First-year cold-start student profiles with zero prior publications suffer 31% lower recommendation precision. 2. Static yearly graph snapshots fail to capture mid-semester shifts in student research interests. 3. Recommending only high-similarity peers creates echo chambers rather than complementary skill squads.",
    pageCount: 9,
    fileSizeBytes: 1125400,
    keywords: [
      { term: "graph attention networks", score: 0.92, domain: "Graph Neural Networks & Recommendation" },
      { term: "collaborator recommendation", score: 0.89, domain: "Graph Neural Networks & Recommendation" },
      { term: "contrastive learning", score: 0.85, domain: "Graph Neural Networks & Recommendation" },
      { term: "research topic discovery", score: 0.81, domain: "Graph Neural Networks & Recommendation" },
      { term: "cold start mitigation", score: 0.77, domain: "Graph Neural Networks & Recommendation" },
    ],
    objectives:
      "Help undergraduate researchers discover both high-impact thesis topics and complementary cross-departmental teammates.",
    methodology:
      "Bipartite GATv2 encoder trained with InfoNCE contrastive loss over student skill graphs and KeyBERT topic nodes.",
    experimentsResults:
      "Benchmarked on 1,450 university projects: achieved 0.84 NDCG@10 (+14.6% over cosine-only matching) and 2.3x faster interdisciplinary team formation.",
    conclusions:
      "Graph-based semantic matching significantly outperforms keyword directories for student research collaboration.",
    limitations:
      "1. First-year cold-start student profiles with zero prior publications suffer 31% lower precision.\n2. Static yearly graph snapshots miss mid-semester interest shifts.\n3. Similarity-only scoring under-weights complementary engineering skills.",
    researchGaps:
      "Inductive zero-shot student onboarding embeddings and diversity-aware complementary skill re-ranking.",
    estimatedReadMinutes: 14,
    methodologyType: "Architecture & Empirical",
    reproducibilityScore: 78,
    drawbackSolutions: [
      {
        id: "gnn-ds-1",
        category: "Cold-Start Data Sparsity",
        limitation:
          "First-year cold-start student profiles with zero prior publications suffer a 31% drop in collaborator matching precision.",
        evidence:
          "Table 3 shows isolated graph nodes lack multi-hop neighborhood aggregation signals.",
        severity: "High",
        proposedSolution:
          "Fuse inductive LLM-generated coursework/project embeddings with zero-shot semantic edges to paper abstracts before GATv2 message passing.",
        suggestedArchitectureOrDataset:
          "Inductive GraphSAGE + BGE-Large Student Bio Embeddings on OpenAlex-Edu",
      },
      {
        id: "gnn-ds-2",
        category: "Temporal Graph Staleness",
        limitation:
          "Static yearly graph snapshots fail to capture rapid mid-semester shifts in student research domains.",
        evidence:
          "Offline batch re-indexing introduces up to 16 weeks of recommendation lag.",
        severity: "Medium",
        proposedSolution:
          "Transition to a Temporal Graph Network (TGN) with streaming edge updates triggered when students bookmark or upload new PDFs.",
        suggestedArchitectureOrDataset:
          "Temporal Graph Networks (TGN) + Incremental pgvector Index",
      },
      {
        id: "gnn-ds-3",
        category: "Skill Echo-Chamber Bias",
        limitation:
          "Optimizing purely for cosine similarity clusters identical skill profiles rather than balanced full-stack research squads.",
        evidence:
          "Post-hoc team audit found 68% of top-3 matches duplicated the same technical role.",
        severity: "Low",
        proposedSolution:
          "Add a submodular Determinantal Point Process (DPP) re-ranker that rewards shared domain interest paired with orthogonal technical skills.",
        suggestedArchitectureOrDataset:
          "DPP Diversity Re-Ranker + Multi-Objective Skill Coverage Scoring",
      },
    ],
    isPublic: true,
    createdAt: "2025-11-22T14:20:00.000Z",
    updatedAt: "2025-11-22T14:20:00.000Z",
  },
];

export const INITIAL_STUDENT_PROFILES: StudentProfileRecord[] = [
  {
    id: "profile-aarav-sharma",
    ownerId: "seed-student-1",
    fullName: "Aarav Sharma",
    department: "School of Computing & IT (REVA University)",
    academicYear: "4th Year B.Tech CSE",
    primaryDomain: "Natural Language Processing & LLMs",
    researchInterests: [
      "Retrieval-Augmented Generation",
      "KeyBERT Keyword Extraction",
      "Scientific PDF Summarization",
    ],
    technicalSkills: ["Python", "FastAPI", "PyMuPDF", "PostgreSQL pgvector", "PyTorch"],
    bio: "Building citation-grounded LLM pipelines for undergraduate literature reviews and structured drawback extraction.",
    consentGranted: true,
    createdAt: "2026-01-12T10:00:00.000Z",
    updatedAt: "2026-01-12T10:00:00.000Z",
  },
  {
    id: "profile-meera-nair",
    ownerId: "seed-student-2",
    fullName: "Meera Nair",
    department: "School of ECE & Embedded AI (REVA University)",
    academicYear: "3rd Year B.Tech ECE",
    primaryDomain: "Smart Campus & IoT Edge Systems",
    researchInterests: [
      "Federated Edge Learning",
      "Smart Campus Microgrids",
      "Quantized Time-Series Transformers",
    ],
    technicalSkills: ["Jetson Orin", "ONNX Runtime", "MQTT", "Python", "Differential Privacy"],
    bio: "Researching low-power edge inference and privacy-preserving federated optimization across smart campus buildings.",
    consentGranted: true,
    createdAt: "2026-01-15T12:00:00.000Z",
    updatedAt: "2026-01-15T12:00:00.000Z",
  },
  {
    id: "profile-dev-kulkarni",
    ownerId: "seed-student-3",
    fullName: "Dev Kulkarni",
    department: "School of AI & Data Science (REVA University)",
    academicYear: "4th Year B.Tech AI & DS",
    primaryDomain: "Graph Neural Networks & Recommendation",
    researchInterests: [
      "Graph Attention Networks",
      "Semantic Similarity Search",
      "Research Topic Discovery",
    ],
    technicalSkills: ["PyTorch Geometric", "TypeScript", "Next.js", "Sentence Transformers", "SQL"],
    bio: "Focused on contrastive representation learning and explainable academic recommendation systems.",
    consentGranted: true,
    createdAt: "2026-01-20T15:30:00.000Z",
    updatedAt: "2026-01-20T15:30:00.000Z",
  },
  {
    id: "profile-diya-reddy",
    ownerId: "seed-student-4",
    fullName: "Diya Reddy",
    department: "School of Computing & IT (REVA University)",
    academicYear: "3rd Year B.Tech CSE (AI)",
    primaryDomain: "Computer Vision & Multimodal AI",
    researchInterests: [
      "Document Layout Analysis",
      "Vision-Language Encoders",
      "Multimodal Equation Parsing",
    ],
    technicalSkills: ["LayoutLMv3", "Python", "OpenCV", "HuggingFace", "React"],
    bio: "Combining OCR-free vision encoders with PDF parsers to extract mathematical equations and multi-column benchmark tables.",
    consentGranted: true,
    createdAt: "2026-02-01T08:45:00.000Z",
    updatedAt: "2026-02-01T08:45:00.000Z",
  },
  {
    id: "profile-private-student",
    ownerId: "seed-student-private",
    fullName: "Vikram Joshi",
    department: "School of Computing & IT (REVA University)",
    academicYear: "4th Year B.Tech CSE",
    primaryDomain: "Natural Language Processing & LLMs",
    researchInterests: ["Retrieval-Augmented Generation", "Scientific Summarization"],
    technicalSkills: ["Python", "PyTorch"],
    bio: "Private researcher profile with collaborator directory consent disabled.",
    consentGranted: false,
    createdAt: "2026-02-03T09:00:00.000Z",
    updatedAt: "2026-02-03T09:00:00.000Z",
  },
];

export const INITIAL_WORKSPACE_NOTES: WorkspaceNoteRecord[] = [
  {
    id: "note-reva-1",
    ownerId: "demo-researcher",
    title: "Baseline benchmark plan for Nougat + PyMuPDF dual-stream parser",
    content:
      "Paired with Diya Reddy to test LayoutLMv3 bounding-box routing on 120 scanned IEEE math papers to resolve the High-Impact Multimodal Parsing Gap.",
    linkedPaperTitle: "Citation-Grounded Retrieval-Augmented Generation for Scientific Literature Synthesis",
    collaboratorName: "Diya Reddy",
    createdAt: "2026-02-16T10:20:00.000Z",
    updatedAt: "2026-02-16T10:20:00.000Z",
  },
];
