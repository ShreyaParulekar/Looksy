import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { lookupFileHash, uploadAndScanFile, VT_MAX_FILE_BYTES } from "@/lib/virustotal";
import type { FileScanResult } from "@/lib/scan-types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_FILE_BYTES = VT_MAX_FILE_BYTES;
const MAX_FILENAME = 255;

function badFilename(name: string): boolean {
  if (!name || name.length > MAX_FILENAME) return true;
  // Reject path traversal / control chars; keep it a basename only.
  if (/[\\/]/.test(name) || /[\x00-\x1f]/.test(name)) return true;
  return false;
}

/** Light magic-byte sniffing — reported as a hint only, never trusted alone. */
function sniffType(buf: Uint8Array): string | null {
  const s = (n: number) => String.fromCharCode(...buf.slice(0, n));
  if (buf.length >= 4 && buf[0] === 0x4d && buf[1] === 0x5a) return "Windows executable (PE)";
  if (buf.length >= 5 && s(5) === "%PDF-") return "PDF document";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "PNG image";
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "JPEG image";
  if (buf.length >= 4 && s(4) === "PK\x03\x04") return "ZIP archive";
  if (buf.length >= 4 && s(4) === "7z\xbc\xaf") return "7-Zip archive";
  if (buf.length >= 12 && s(4) === "RIFF" && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return "WebP image";
  if (buf.length >= 6 && (s(6) === "GIF87a" || s(6) === "GIF89a")) return "GIF image";
  if (buf.length >= 4 && s(4) === "%!PS") return "PostScript";
  if (buf.length >= 4 && s(4) === "\x7fELF") return "ELF executable";
  if (buf.length >= 2 && buf[0] === 0xd0 && buf[1] === 0xcf && buf.length >= 8 && buf[4] === 0x11 && buf[5] === 0xe0 && buf[6] === 0xa1 && buf[7] === 0xb1)
    return "Microsoft Compound File (OLE)";
  return null;
}

const SNIFF_GROUPS: Record<string, string> = {
  "Windows executable (PE)": "executable",
  "ELF executable": "executable",
  "PDF document": "document",
  "PNG image": "image",
  "JPEG image": "image",
  "GIF image": "image",
  "WebP image": "image",
  "ZIP archive": "archive",
  "7-Zip archive": "archive",
  "PostScript": "document",
  "Microsoft Compound File (OLE)": "document",
};

const EXT_GROUPS: Record<string, string> = {
  exe: "executable", dll: "executable", scr: "executable", com: "executable", bat: "executable",
  cmd: "executable", pif: "executable", msi: "executable", app: "executable",
  pdf: "document", doc: "document", docx: "document", xls: "document", xlsx: "document",
  ppt: "document", pptx: "document", odt: "document", rtf: "document", txt: "document",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", bmp: "image", svg: "image",
  zip: "archive", rar: "archive", "7z": "archive", tar: "archive", gz: "archive",
};

/** Cross-check a sniffed type label against the filename extension. */
function sniffMismatch(sniffed: string | null | undefined, filename: string): boolean {
  if (!sniffed) return false;
  const sg = SNIFF_GROUPS[sniffed];
  if (!sg) return false;
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const eg = EXT_GROUPS[ext];
  return !!eg && eg !== sg;
}

function baseResult(
  filename: string,
  sha256: string,
  size?: number,
  fileType?: string | null,
  clientSniff?: string | null
): Partial<FileScanResult> {
  // The hash-lookup phase never sees file bytes — the client-side magic-byte
  // sniff is the only type evidence, so it doubles as the detected type.
  const out: Partial<FileScanResult> = { filename, sha256, size, fileType: fileType ?? clientSniff ?? null, provider: "VirusTotal" };
  if (clientSniff) {
    out.clientSniff = clientSniff;
    if (sniffMismatch(clientSniff, filename)) out.extensionMismatch = true;
  }
  return out;
}

export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch {
    return NextResponse.json({ error: "Analysis failed unexpectedly — please try again." }, { status: 500 });
  }
}

async function handle(request: Request) {
  if (!rateLimit(`file:${clientKey(request)}`, 6, 60000))
    return NextResponse.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429 });

  const ctype = request.headers.get("content-type") ?? "";

  // ---- Phase 2: file upload (multipart, explicit user consent already given client-side) ----
  if (ctype.includes("multipart/form-data")) {
    let fd: FormData;
    try {
      fd = await request.formData();
    } catch {
      return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
    }
    const consent = fd.get("consent");
    if (consent !== "yes")
      return NextResponse.json({ error: "Upload consent is required before sending a file to VirusTotal." }, { status: 400 });
    const file = fd.get("file");
    const claimedHash = String(fd.get("sha256") ?? "").toLowerCase();
    const claimedName = String(fd.get("filename") ?? "");
    const clientSniff = String(fd.get("sniffed") ?? "").slice(0, 80) || null;
    if (!(file instanceof Blob)) return NextResponse.json({ error: "No file provided." }, { status: 400 });
    if (badFilename(claimedName)) return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
    if (!/^[a-f0-9]{64}$/.test(claimedHash)) return NextResponse.json({ error: "Invalid SHA-256 hash." }, { status: 400 });
    if (file.size === 0) return NextResponse.json({ error: "The file is empty." }, { status: 400 });
    if (file.size > MAX_FILE_BYTES)
      return NextResponse.json(
        { error: `File too large — VirusTotal accepts files up to ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB.` },
        { status: 413 }
      );

    const buf = new Uint8Array(await file.arrayBuffer());
    const actualHash = createHash("sha256").update(buf).digest("hex");
    if (actualHash !== claimedHash)
      return NextResponse.json({ error: "File content does not match the declared hash — please re-select the file." }, { status: 400 });

    const fileType = sniffType(buf);
    const base = baseResult(claimedName, actualHash, file.size, fileType, clientSniff ?? sniffType(buf));
    const result = await uploadAndScanFile(new Blob([buf]), claimedName, base);
    return NextResponse.json(result);
  }

  // ---- Phase 1: hash lookup (JSON) ----
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const sha256 = typeof body?.sha256 === "string" ? body.sha256.trim().toLowerCase() : "";
  const filename = typeof body?.filename === "string" ? body.filename.trim() : "";
  const size = typeof body?.size === "number" ? body.size : undefined;
  const clientSniff = typeof body?.sniffed === "string" ? body.sniffed.slice(0, 80) : null;
  if (!/^[a-f0-9]{64}$/.test(sha256))
    return NextResponse.json({ error: "A valid SHA-256 hash is required." }, { status: 400 });
  if (badFilename(filename)) return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  if (size != null && (size <= 0 || size > MAX_FILE_BYTES))
    return NextResponse.json(
      { error: `File too large — VirusTotal accepts files up to ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB.` },
      { status: 413 }
    );

  const result: FileScanResult = await lookupFileHash(sha256, baseResult(filename, sha256, size, null, clientSniff));
  return NextResponse.json(result);
}
