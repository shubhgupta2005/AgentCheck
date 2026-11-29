import { describe, expect, it } from "vitest";
import { extractSkills, matchSkills } from "../skills";

const RESUME = `Built CourseMap, a Canvas LTI 1.3 tool in Next.js with OAuth2 and JWT validation.
Integrated Firebase Admin SDK/Firestore. Architected a multi-tenant SaaS with Postgres RLS.
Electron companion app; Razorpay billing. n8n data ingestion pipeline with Gemini and Firecrawl into Supabase.
pgvector schema for vector search. Languages: Python, Java, C++, TypeScript, SQL, Bash.
React, Node.js, Express, Django, PostgreSQL, MongoDB, REST APIs, Git, CI/CD, LangChain, RAG, Pinecone,
Scikit-learn, Pandas, NumPy, PyTorch, YOLO, CLIP, PYNQ-Z2 (FPGA), Docker.`;

describe("extractSkills", () => {
  const skills = extractSkills(RESUME);

  it("finds the stack on a real resume", () => {
    for (const s of ["Python", "Java", "TypeScript", "C++", "SQL", "Next.js", "React", "Node.js", "Django", "PostgreSQL",
      "MongoDB", "Supabase", "Firebase", "RAG", "LangChain", "Vector databases", "PyTorch", "Docker", "CI/CD", "Git",
      "Electron", "n8n / automation", "Payments", "Auth / OAuth", "Multi-tenant SaaS", "FPGA", "Computer Vision", "REST APIs"]) {
      expect(skills, s).toContain(s);
    }
  });

  it("does not confuse Java with JavaScript", () => {
    expect(extractSkills("Strong JavaScript skills")).not.toContain("Java");
    expect(extractSkills("Java and Spring Boot")).toEqual(expect.arrayContaining(["Java", "Spring"]));
  });

  it("avoids common-word false positives", () => {
    const s = extractSkills("Express interest by email. The rest of the team will node along. Go-to-market lead. Excellent communication.");
    expect(s).not.toContain("Express");
    expect(s).not.toContain("REST APIs");
    expect(s).not.toContain("Node.js");
    expect(s).not.toContain("Go");
    expect(s).not.toContain("Excel");
    expect(extractSkills("A tool embedded into Canvas LMS")).not.toContain("Embedded");
    expect(extractSkills("Embedded systems in C")).toContain("Embedded");
  });

  it("recognises Go only in a skills context", () => {
    expect(extractSkills("Backend in Go, Postgres and Redis")).toContain("Go");
    expect(extractSkills("We use Golang")).toContain("Go");
  });
});

describe("matchSkills", () => {
  it("scores the share of the job's skills you have", () => {
    const m = matchSkills(["Python", "React", "SQL"], ["Python", "SQL", "Kubernetes", "AWS"]);
    expect(m).toEqual({ score: 50, matched: ["Python", "SQL"], missing: ["Kubernetes", "AWS"] });
  });

  it("returns no score when the posting names too few skills", () => {
    expect(matchSkills(["Python"], ["Python", "SQL"]).score).toBeNull();
  });
});
