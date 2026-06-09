import { spawn } from "child_process";
import path from "path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function runDataCli(cmd: "load" | "save", payload?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const root = path.join(process.cwd(), "..");
    const script = path.join(root, "scripts", "data_cli.py");
    const py = process.env.PYTHON_PATH ?? "python3";
    const args = [script, cmd];
    const proc = spawn(py, args, { cwd: root, stdio: ["pipe", "pipe", "pipe"] });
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
      if (code !== 0) reject(new Error(stderr || `data_cli ${cmd} exit ${code}`));
      else resolve(stdout);
    });

    if (payload) {
      proc.stdin.write(payload);
      proc.stdin.end();
    } else {
      proc.stdin.end();
    }
  });
}

export async function GET() {
  try {
    const raw = await runDataCli("load");
    return NextResponse.json(JSON.parse(raw));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Error cargando datos" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.text();
    const raw = await runDataCli("save", body);
    return NextResponse.json(JSON.parse(raw));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Error guardando datos" },
      { status: 500 }
    );
  }
}
