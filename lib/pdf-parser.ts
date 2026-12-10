export interface PdfValidationResult {
  valid: boolean;
  error?: string;
}

export const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

export function validatePdfBuffer(
  bytes: Uint8Array,
  fileName: string
): PdfValidationResult {
  if (!fileName || !fileName.toLowerCase().endsWith(".pdf")) {
    return { valid: false, error: "Only .pdf research manuscripts are supported." };
  }
  if (!bytes || bytes.length < 8) {
    return { valid: false, error: "The uploaded PDF file appears empty or truncated." };
  }
  if (bytes.length > MAX_PDF_BYTES) {
    return { valid: false, error: "PDF file exceeds the 20 MB maximum size limit." };
  }
  // Verify %PDF- binary signature
  const header = String.fromCharCode(
    bytes[0],
    bytes[1],
    bytes[2],
    bytes[3],
    bytes[4]
  );
  if (header !== "%PDF-") {
    return {
      valid: false,
      error: "Invalid PDF binary signature. Please upload an authentic PDF document.",
    };
  }
  return { valid: true };
}

function escapePdfLiteral(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function unescapePdfLiteral(input: string): string {
  return input.replace(/\\\(/g, "(").replace(/\\\)/g, ")").replace(/\\\\/g, "\\");
}

export function buildSampleAcademicPdfBytes(opts: {
  title: string;
  authors: string;
  year: string;
  domain: string;
  abstractText: string;
  bodyText: string;
}): Uint8Array {
  const safeTitle = escapePdfLiteral(opts.title);
  const safeAuthor = escapePdfLiteral(opts.authors);
  const lines = [
    opts.title,
    `Authors: ${opts.authors} (${opts.year})`,
    `Domain: ${opts.domain}`,
    `Abstract: ${opts.abstractText}`,
    opts.bodyText,
  ];
  const streamText = lines
    .map((line, i) => `BT /F1 11 Tf 48 ${740 - i * 24} Td (${escapePdfLiteral(line)}) Tj ET`)
    .join("\n");

  const pdfString = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >> endobj
4 0 obj << /Length ${streamText.length} >> stream
${streamText}
endstream endobj
5 0 obj << /Title (${safeTitle}) /Author (${safeAuthor}) >> endobj
trailer << /Root 1 0 R /Info 5 0 R >>
%%EOF`;

  return new TextEncoder().encode(pdfString);
}

export function extractTextFromRawPdfBytes(bytes: Uint8Array): {
  text: string;
  pageCount: number;
  infoTitle?: string;
  infoAuthor?: string;
} {
  const raw = new TextDecoder("latin1").decode(bytes);
  const pageMatches = raw.match(/\/Type\s*\/Page\b/g);
  const pageCount = Math.max(1, pageMatches ? pageMatches.length : 1);

  const titleMatch = raw.match(/\/Title\s*\(((?:\\.|[^\\)])*)\)/);
  const authorMatch = raw.match(/\/Author\s*\(((?:\\.|[^\\)])*)\)/);

  const extractedFragments: string[] = [];
  const tjRegex = /\(((?:\\.|[^\\)])*)\)\s*Tj/g;
  let match: RegExpExecArray | null;
  while ((match = tjRegex.exec(raw)) !== null) {
    extractedFragments.push(unescapePdfLiteral(match[1]));
  }

  return {
    text: extractedFragments.join("\n").trim(),
    pageCount,
    infoTitle: titleMatch ? unescapePdfLiteral(titleMatch[1]) : undefined,
    infoAuthor: authorMatch ? unescapePdfLiteral(authorMatch[1]) : undefined,
  };
}
