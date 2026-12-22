export interface ProjectItem {
  id: string
  index: string
  name: string
  tagline: string
  summary: string
  stack: string[]
  highlights: string[]
  repoUrl: string
  liveUrl?: string
  badge?: string
}

export interface ExperienceItem {
  role: string
  company: string
  location: string
  period: string
  bullets: string[]
}

export interface SkillGroup {
  category: string
  jp: string
  items: string[]
}

export interface AchievementItem {
  title: string
  detail: string
  linkLabel?: string
  linkUrl?: string
}

export const RESUME_PDF_URL =
  'https://github.com/sohamchitimali/sohamchitimali/releases/latest/download/Soham_Chitimali_Resume.pdf'

export const PROFILE = {
  name: 'Soham Chitimali',
  hiName: 'सोहम चितिमाली',
  jpName: 'ソハム・チティマリ',
  role: 'Full-Stack & AI Engineer · Systems',
  location: 'Hyderabad, India',
  coords: '19.07°N 72.87°E',
  education: 'B.Tech CSE · CVR College of Engineering · CGPA 8.9/10.0 (2026)',
  exploring: ['AI Systems', 'Distributed Backends', 'Blockchain'],
  email: 'sohamchitimalipro@gmail.com',
  links: [
    { label: 'GitHub', href: 'https://github.com/sohamchitimali' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/sohamchitimali' },
    { label: 'LeetCode', href: 'https://www.leetcode.com/sohamchitimali' },
    {
      label: 'Credly',
      href: 'https://www.credly.com/users/sohamchitimali/badges/credly',
    },
  ],
} as const

export const PROJECTS: ProjectItem[] = [
  {
    id: 'habition',
    index: '01',
    name: 'Habition',
    tagline: 'Social Habit, Accountability & Compliance-Grade Backend Platform',
    summary:
      '6-service Java 21 / Spring Boot 3.5 microservices platform with reactive Spring Cloud Gateway, transactional outbox async pipelines, Resilience4j circuit breakers, and Meilisearch geo-ranked discovery.',
    stack: [
      'Java 21',
      'Spring Boot 3.5',
      'React',
      'TypeScript',
      'PostgreSQL',
      'Meilisearch',
      'JobRunr',
      'Docker',
    ],
    highlights: [
      'Architected 6 Spring Boot microservices behind reactive Spring Cloud Gateway (WebFlux GlobalFilter + JJWT propagation) and declarative OpenFeign RPCs.',
      'Engineered crash-proof async delivery using a Transactional Outbox paired with JobRunr and PostgreSQL FOR UPDATE SKIP LOCKED batch claiming plus DEAD_LETTER routing.',
      'Hardened concurrency with JPA pessimistic/optimistic locking, atomic INSERT ... ON CONFLICT rate limiting, and Resilience4j circuit breakers degrading Meilisearch and Gemini gracefully.',
      'Tuned JVM flags (SerialGC, TieredStopAtLevel=1, -Xss256k) to run all 6 services inside a 512 MB container alongside O(1) rolling-sum consistency analytics.',
    ],
    repoUrl: 'https://github.com/sohamchitimali/habition',
    liveUrl: 'https://habition.pages.dev',
  },
  {
    id: 'mindcare',
    index: '02',
    name: 'MindCare',
    tagline: 'AI Mental Health Tracking & Clinical Risk Scoring Platform',
    summary:
      'End-to-end Python NLP pipeline (Flask, spaCy custom NER, NLTK VADER) paired with Gemini API session summaries, React dashboards, and Convex time-series tracking.',
    stack: [
      'Python',
      'Flask',
      'spaCy',
      'NLTK VADER',
      'scikit-learn',
      'Gemini API',
      'React',
      'Convex',
    ],
    highlights: [
      'Trained a custom spaCy Named Entity Recognition (NER) model across 50 epochs to extract MENTAL_HEALTH_CONCERN entities and classify 39 concern categories with negation-aware normalization.',
      'Engineered a composite mood and risk-scoring engine combining VADER sentiment polarity, 1–10 intensity weights, 5 emotion lexicons, and crisis triggers to automate clinical alerts (score >= 8).',
      'Built time-series trend visualizations and PDF clinical reports backed by Gemini API summaries and 9 indexed Convex tables in collaboration with psychiatrists and therapists.',
    ],
    repoUrl: 'https://github.com/sohamchitimali/mindcare',
    liveUrl: 'https://kalravhealth.netlify.app/',
    badge: 'Google Solutions Challenge · Top 5/25',
  },
  {
    id: 'fintalk',
    index: '03',
    name: 'FinTalk',
    tagline: 'Voice-Driven Multilingual Financial Assistance AI Platform',
    summary:
      '23-language (English + 22 Indic) voice-first financial assistant combining React, Node.js, FastAPI, OpenAI Whisper, AI4Bharat IndicConformer-600M, and AWS Bedrock Agents.',
    stack: [
      'React',
      'TypeScript',
      'Node.js',
      'FastAPI',
      'AWS Bedrock',
      'AWS Textract',
      'OpenAI Whisper',
      'NVIDIA NeMo',
    ],
    highlights: [
      'Orchestrated specialized AWS Bedrock Agents & Knowledge Bases with S3-backed ingestion, structured JSON budget mutations, and automated Aadhaar/PAN KYC OCR via AWS Textract.',
      'Engineered a 23-language voice pipeline with client-side 16 kHz PCM WAV capture, FFmpeg transcoding, and two-stage ASR routing across OpenAI Whisper and AI4Bharat IndicConformer-600M.',
      'Delivered cached TTS playback and interactive Recharts income, expense, and savings dashboards.',
    ],
    repoUrl: 'https://github.com/sohamchitimali/fintalk',
  },
  {
    id: 'portfolio',
    index: '04',
    name: 'Portfolio',
    tagline: 'Monochrome Topographic Developer Portfolio on Cloudflare Pages',
    summary:
      'Black-and-white cartographic portfolio featuring a 60fps 2D articulated Ghibli avatar that climbs out and leaps along with your scroll.',
    stack: [
      'React',
      'TypeScript',
      'Vite',
      'SVG 2-Bone IK',
      'SVG Isolines',
      'Cloudflare Pages',
    ],
    highlights: [
      'Procedural marching-squares topographic contour backdrop paired with a 60fps SVG 2-bone IK Ghibli avatar that climbs out of its hero box and jumps from ledge to ledge on scroll.',
      'Accessible native <dialog> case-study viewer, OS-synced light/dark monochrome scheme with zero-FOUC inline boot, and reduced-motion controls.',
      'Connected directly to GitHub Actions LaTeX CI so resume updates propagate automatically.',
    ],
    repoUrl: 'https://github.com/sohamchitimali/sohamchitimali-portfolio',
    liveUrl: 'https://sohamchitimali.pages.dev/',
  },
]

export const EXPERIENCE: ExperienceItem[] = [
  {
    role: 'Java Software Engineer Trainee & Forward Deployed Engineer Trainee',
    company: 'Hitachi Digital Services (GlobalLogic)',
    location: 'Hyderabad, Offline',
    period: 'June 2026 – Present',
    bullets: [
      'Engineered a grounded Python RAG pipeline (in code and Langflow) with custom MetadataEnricher, Ollama embeddings, ChromaDB, MetadataFilter, and BGEReranker feeding local IBM Granite 3.1 MoE 1.5B.',
      'Selected for the Forward Deployed Engineer (FDE) batch out of 120+ interns; built multi-agent Python systems with Google ADK featuring parallel agents, tool calling, HITL verification, and Langfuse tracing.',
      'Developed full-stack Java (Spring Boot) features and completed Google Cloud (GCP) hands-on training in GKE DevOps workflows and Cloud Load Balancing.',
    ],
  },
  {
    role: 'Summer of AI Intern',
    company: 'Viswam.AI · IIIT Hyderabad',
    location: 'India (Remote / Offline)',
    period: 'June 2025 – August 2025',
    bullets: [
      'Built Meme Ruchulu, a full-stack web platform using Python (FastAPI, Pydantic), React/TypeScript, Supabase (PostgreSQL), and Gemini API for community meme creation and dataset ingestion.',
      'Cleaned and analyzed multilingual Indic corpora using Pandas and NumPy, and assisted in fine-tuning and evaluating small language models over Git/Linux workflows.',
    ],
  },
]

export const SKILLS: SkillGroup[] = [
  {
    category: 'LANGUAGES & WEB',
    jp: '言語・ウェブ',
    items: [
      'Python (FastAPI)',
      'TypeScript',
      'JavaScript',
      'Java (Spring Boot)',
      'React',
      'Node.js',
      'SQL (PostgreSQL, MySQL)',
      'MongoDB',
      'Convex',
    ],
  },
  {
    category: 'ML, DATA & GENAI',
    jp: '生成AI・機械学習',
    items: [
      'RAG Pipelines',
      'Google ADK',
      'Langfuse',
      'Langflow',
      'Ollama',
      'ChromaDB',
      'BGE Reranker',
      'AWS Bedrock',
      'Gemini API',
      'NLP (spaCy, VADER)',
      'scikit-learn',
      'Pandas & NumPy',
    ],
  },
  {
    category: 'CLOUD & ENGINEERING',
    jp: 'クラウド・基盤',
    items: [
      'GCP (GKE, Load Balancing)',
      'AWS (Textract, S3)',
      'Docker',
      'CI/CD',
      'Linux',
      'Git & GitHub',
      'Pytest',
      'JWT / BCrypt / HMAC-SHA256',
    ],
  },
]

export const ACHIEVEMENTS: AchievementItem[] = [
  {
    title: 'Google Solutions Challenge (Feb 2025)',
    detail: 'MindCare AI app — Certificate of Merit, Top 5 / 25 teams',
    linkLabel: 'Live',
    linkUrl: 'https://kalravhealth.netlify.app/',
  },
  {
    title: 'Nasscom GenAI Hackathon (Mar 2025)',
    detail: 'Basho AI travel guide — Top 15 / 110+ teams',
    linkLabel: 'Live',
    linkUrl: 'https://bashostories.netlify.app/',
  },
  {
    title: 'VNR Hackathon (Jan 2025)',
    detail: 'BrandBoost creator marketplace — Top 15 / 60+ teams',
    linkLabel: 'Live',
    linkUrl: 'https://brandboostshine.netlify.app/',
  },
  {
    title: 'Smart India Hackathon (2024)',
    detail: 'Real-time INCOIS ship routing (RRT*, Hybrid A*, MOPBD*, CBS-D*) — Top 50 / 100+ teams',
    linkLabel: 'Video',
    linkUrl: 'https://youtu.be/EkTDDw3ZN8g',
  },
]

export const CERTIFICATIONS: string[] = [
  'GL Certified AI Professional (AI 201 Data Science, AI 205, AI 206)',
  'Google Cloud Career Launchpad — Generative AI Track (ID: ZZoC7i3F)',
  'Anthropic Certifications — Claude Certified Architect, Developer & Associate',
  'Oracle Academy — Database Design, SQL & PL/SQL',
]
