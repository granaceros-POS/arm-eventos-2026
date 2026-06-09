import { spawn } from "child_process";
import path from "path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function runPdfCli(payload: string): Promise<{ filename: string; buffer: Buffer }> {
  return new Promise((resolve, reject) => {
    const root = path.join(process.cwd(), "..");
    const script = path.join(root, "scripts", "pdf_cli.py");
    const py = process.env.PYTHON_PATH ?? "python3";

    const proc = spawn(py, [script], { cwd: root, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `pdf_cli exit ${code}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout) as { filename: string; pdf_b64: string };
        resolve({
          filename: parsed.filename,
          buffer: Buffer.from(parsed.pdf_b64, "base64"),
        });
      } catch (e) {
        reject(new Error(`Invalid PDF output: ${stdout.slice(0, 200)}`));
      }
    });

    proc.stdin.write(payload);
    proc.stdin.end();
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const { filename, buffer } = await runPdfCli(body);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Error generando PDF" },
      { status: 500 }
    );
  }
}
