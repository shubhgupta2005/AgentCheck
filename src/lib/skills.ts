/**
 * Deterministic skill extraction + resume↔job matching. Runs anywhere (browser or server),
 * needs no API key, and is instant — the AI tailoring step builds on top of it.
 */

export type SkillCategory = "language" | "frontend" | "backend" | "data" | "ai" | "cloud" | "tools" | "cs" | "mobile" | "embedded";

interface SkillDef {
  name: string;
  category: SkillCategory;
  /** Case-insensitive unless the pattern sets its own flags. */
  patterns: (string | RegExp)[];
}

const w = (s: string) => new RegExp(`(?<![\\w+#.])${s}(?![\\w+#])`, "i");

const SKILLS: SkillDef[] = [
  // Languages
  { name: "Python", category: "language", patterns: ["python"] },
  { name: "Java", category: "language", patterns: [/(?<![\w.])java(?!\s?script)(?![\w])/i] },
  { name: "JavaScript", category: "language", patterns: ["javascript", "ecmascript", /(?<![\w.])js(?![\w])/i] },
  { name: "TypeScript", category: "language", patterns: ["typescript", /(?<![\w.])ts(?![\w])/] },
  { name: "Go", category: "language", patterns: ["golang", /(?<=(?:[,/(]\s?|\bin\s))Go(?=[\s,/)]|$)/] },
  { name: "Rust", category: "language", patterns: ["rust"] },
  { name: "C++", category: "language", patterns: [/c\+\+/i, "cpp"] },
  { name: "C", category: "language", patterns: [/(?<![\w+#.])C(?![\w+#.])(?=\s*(?:,|\/|and|or|programming|\)|$))/] },
  { name: "C#", category: "language", patterns: [/c#/i, /\.net(?![\w])/i, "dotnet"] },
  { name: "Kotlin", category: "language", patterns: ["kotlin"] },
  { name: "Swift", category: "language", patterns: ["swift"] },
  { name: "Ruby", category: "language", patterns: ["ruby"] },
  { name: "PHP", category: "language", patterns: ["php"] },
  { name: "Scala", category: "language", patterns: ["scala"] },
  { name: "SQL", category: "data", patterns: ["sql"] },
  { name: "Bash", category: "tools", patterns: ["bash", "shell scripting"] },

  // Frontend
  { name: "React", category: "frontend", patterns: ["react", "react\\.js", "reactjs"] },
  { name: "Next.js", category: "frontend", patterns: ["next\\.js", "nextjs"] },
  { name: "Vue", category: "frontend", patterns: ["vue", "vue\\.js", "vuejs", "nuxt"] },
  { name: "Angular", category: "frontend", patterns: ["angular"] },
  { name: "Svelte", category: "frontend", patterns: ["svelte"] },
  { name: "HTML/CSS", category: "frontend", patterns: ["html", "css"] },
  { name: "Tailwind", category: "frontend", patterns: ["tailwind"] },
  { name: "Redux", category: "frontend", patterns: ["redux", "zustand"] },

  // Backend
  { name: "Node.js", category: "backend", patterns: ["node\\.js", "nodejs"] },
  { name: "Express", category: "backend", patterns: ["express\\.js", "expressjs"] },
  { name: "Django", category: "backend", patterns: ["django"] },
  { name: "Flask", category: "backend", patterns: ["flask"] },
  { name: "FastAPI", category: "backend", patterns: ["fastapi"] },
  { name: "Spring", category: "backend", patterns: ["spring boot", "springboot", "spring framework"] },
  { name: "REST APIs", category: "backend", patterns: ["restful", "rest apis?", "rest services?", "rest endpoints?"] },
  { name: "GraphQL", category: "backend", patterns: ["graphql"] },
  { name: "gRPC", category: "backend", patterns: ["grpc"] },
  { name: "Microservices", category: "backend", patterns: ["microservices?"] },
  { name: "System Design", category: "cs", patterns: ["system design", "distributed systems?", "scalab(le|ility)"] },

  // Data stores
  { name: "PostgreSQL", category: "data", patterns: ["postgres", "postgresql"] },
  { name: "MySQL", category: "data", patterns: ["mysql"] },
  { name: "MongoDB", category: "data", patterns: ["mongodb", "mongo"] },
  { name: "Redis", category: "data", patterns: ["redis"] },
  { name: "Elasticsearch", category: "data", patterns: ["elasticsearch", "opensearch"] },
  { name: "Kafka", category: "data", patterns: ["kafka"] },
  { name: "RabbitMQ", category: "data", patterns: ["rabbitmq"] },
  { name: "Supabase", category: "data", patterns: ["supabase"] },
  { name: "Firebase", category: "data", patterns: ["firebase", "firestore"] },
  { name: "DynamoDB", category: "data", patterns: ["dynamodb"] },
  { name: "Spark", category: "data", patterns: ["spark", "pyspark"] },
  { name: "Airflow", category: "data", patterns: ["airflow"] },
  { name: "dbt", category: "data", patterns: ["dbt"] },
  { name: "Snowflake", category: "data", patterns: ["snowflake"] },
  { name: "BigQuery", category: "data", patterns: ["bigquery"] },
  { name: "Pandas", category: "data", patterns: ["pandas"] },
  { name: "NumPy", category: "data", patterns: ["numpy"] },
  { name: "Excel", category: "data", patterns: ["excel"] },
  { name: "Tableau / Power BI", category: "data", patterns: ["tableau", "power bi", "powerbi", "looker"] },
  { name: "ETL", category: "data", patterns: ["etl", "elt", "data pipelines?"] },

  // AI / ML
  { name: "Machine Learning", category: "ai", patterns: ["machine learning", /(?<![\w.])ML(?![\w])/] },
  { name: "Deep Learning", category: "ai", patterns: ["deep learning", "neural networks?"] },
  { name: "PyTorch", category: "ai", patterns: ["pytorch", "torch"] },
  { name: "TensorFlow", category: "ai", patterns: ["tensorflow", "keras"] },
  { name: "scikit-learn", category: "ai", patterns: ["scikit-learn", "sklearn", "scikit learn"] },
  { name: "LLMs", category: "ai", patterns: ["llms?", "large language models?", "gpt", "claude", "gemini", "openai", "anthropic"] },
  { name: "RAG", category: "ai", patterns: ["rag", "retrieval[- ]augmented"] },
  { name: "LangChain", category: "ai", patterns: ["langchain", "llamaindex", "langgraph"] },
  { name: "Vector databases", category: "ai", patterns: ["vector (db|database|search|store)s?", "pgvector", "pinecone", "weaviate", "qdrant", "chroma", "embeddings?"] },
  { name: "Agents", category: "ai", patterns: ["ai agents?", "agentic", "mcp", "tool calling", "function calling"] },
  { name: "Prompt engineering", category: "ai", patterns: ["prompt engineering", "prompting", "evals?"] },
  { name: "NLP", category: "ai", patterns: ["nlp", "natural language processing"] },
  { name: "Computer Vision", category: "ai", patterns: ["computer vision", "opencv", "yolo", "image recognition", "object detection"] },
  { name: "MLOps", category: "ai", patterns: ["mlops", "model deployment", "mlflow", "kubeflow"] },

  // Cloud / DevOps
  { name: "AWS", category: "cloud", patterns: ["aws", "amazon web services", "ec2", "s3", "lambda"] },
  { name: "GCP", category: "cloud", patterns: ["gcp", "google cloud"] },
  { name: "Azure", category: "cloud", patterns: ["azure"] },
  { name: "Docker", category: "cloud", patterns: ["docker", "containeri[sz]ation", "containeri[sz]ed"] },
  { name: "Kubernetes", category: "cloud", patterns: ["kubernetes", "k8s", "helm"] },
  { name: "Terraform", category: "cloud", patterns: ["terraform", "infrastructure as code", "iac", "pulumi"] },
  { name: "CI/CD", category: "cloud", patterns: ["ci/cd", "ci\\s?/\\s?cd", "github actions", "jenkins", "gitlab ci", "continuous (integration|deployment)"] },
  { name: "Linux", category: "cloud", patterns: ["linux", "unix"] },
  { name: "Vercel", category: "cloud", patterns: ["vercel", "netlify"] },
  { name: "Observability", category: "cloud", patterns: ["observability", "prometheus", "grafana", "datadog", "opentelemetry", "monitoring"] },

  // Tools / practices
  { name: "Git", category: "tools", patterns: ["git", "github", "gitlab"] },
  { name: "Testing", category: "tools", patterns: ["unit tests?", "testing", "jest", "pytest", "vitest", "cypress", "playwright", "tdd"] },
  { name: "Electron", category: "tools", patterns: ["electron"] },
  { name: "n8n / automation", category: "tools", patterns: ["n8n", "zapier", "workflow automation"] },
  { name: "Web scraping", category: "tools", patterns: ["web scraping", "scraping", "crawlers?", "firecrawl", "puppeteer", "selenium"] },
  { name: "Payments", category: "backend", patterns: ["payments?", "razorpay", "stripe"] },
  { name: "Auth / OAuth", category: "backend", patterns: ["oauth2?", "jwt", "authentication", "sso", "openid"] },
  { name: "Security", category: "backend", patterns: ["application security", "appsec", "owasp", "security"] },
  { name: "Multi-tenant SaaS", category: "backend", patterns: ["multi[- ]tenant", "saas"] },

  // CS fundamentals
  { name: "Data Structures & Algorithms", category: "cs", patterns: ["data structures", "algorithms", "dsa", "leetcode", "problem[- ]solving"] },
  { name: "OOP", category: "cs", patterns: ["object[- ]oriented", "oop", "design patterns"] },
  { name: "Operating Systems", category: "cs", patterns: ["operating systems", "concurrency", "multithreading"] },
  { name: "Computer Networks", category: "cs", patterns: ["computer networks", "networking", "tcp/ip"] },
  { name: "DBMS", category: "cs", patterns: ["dbms", "database design", "data modell?ing", "indexing"] },

  // Mobile / embedded
  { name: "Android", category: "mobile", patterns: ["android"] },
  { name: "iOS", category: "mobile", patterns: ["ios", "swiftui"] },
  { name: "React Native", category: "mobile", patterns: ["react native"] },
  { name: "Flutter", category: "mobile", patterns: ["flutter", "dart"] },
  { name: "Embedded", category: "embedded", patterns: ["embedded systems?", "embedded (c|software|linux|engineer(ing)?)", "firmware", "microcontrollers?", "rtos", "arduino", "raspberry pi"] },
  { name: "FPGA", category: "embedded", patterns: ["fpga", "verilog", "vhdl", "hls", "zynq", "pynq"] },
];

const COMPILED = SKILLS.map((s) => ({
  ...s,
  regexes: s.patterns.map((p) => (typeof p === "string" ? w(p) : p)),
}));

/** Skills mentioned in a block of text, in dictionary order. */
export function extractSkills(text: string): string[] {
  if (!text) return [];
  return COMPILED.filter((s) => s.regexes.some((re) => re.test(text))).map((s) => s.name);
}

export function skillCategory(name: string): SkillCategory | undefined {
  return SKILLS.find((s) => s.name === name)?.category;
}

export interface SkillMatch {
  /** 0–100, or null when the posting names too few skills to judge. */
  score: number | null;
  matched: string[];
  missing: string[];
}

/** Below this many recognised skills a percentage would be noise. */
const MIN_JOB_SKILLS = 3;

export function matchSkills(resumeSkills: string[], jobSkills: string[]): SkillMatch {
  const have = new Set(resumeSkills);
  const matched = jobSkills.filter((s) => have.has(s));
  const missing = jobSkills.filter((s) => !have.has(s));
  const score = jobSkills.length >= MIN_JOB_SKILLS ? Math.round((100 * matched.length) / jobSkills.length) : null;
  return { score, matched, missing };
}
