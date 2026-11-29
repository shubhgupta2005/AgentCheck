import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Extracts plain text from an uploaded resume. Nothing is stored: the text goes back
 * to the browser, which keeps it locally.
 */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Attach a PDF or .txt file." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File is larger than 5 MB." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  try {
    let text: string;
    if (isPdf) {
      const pdf = await getDocumentProxy(bytes);
      const out = await extractText(pdf, { mergePages: true });
      text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
    } else if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name)) {
      text = new TextDecoder().decode(bytes);
    } else {
      return NextResponse.json({ error: "Upload a PDF or .txt file (or paste your resume text)." }, { status: 415 });
    }
    text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (text.length < 200) {
      return NextResponse.json(
        { error: "Couldn't read much text from this file — it may be a scanned image. Paste your resume text instead." },
        { status: 422 },
      );
    }
    return NextResponse.json({ text: text.slice(0, 30_000), name: file.name });
  } catch {
    return NextResponse.json({ error: "Couldn't read this PDF. Try another export or paste the text." }, { status: 422 });
  }
}
