import type { IncomingMessage, ServerResponse } from "http";
import { app } from "../backend/src/app";

function normalizeVercelRequestUrl(req: IncomingMessage): void {
  const rawUrl = req.url || "/";
  const queryIndex = rawUrl.indexOf("?");
  if (queryIndex < 0) return;

  const searchParams = new URLSearchParams(rawUrl.slice(queryIndex + 1));
  if (!searchParams.has("__vercel_path")) return;

  const vercelPath = searchParams.get("__vercel_path") || "";
  searchParams.delete("__vercel_path");
  const remainingQuery = searchParams.toString();
  const cleanSubpath = vercelPath.replace(/^\/+/, "");

  req.url = `/api${cleanSubpath ? `/${cleanSubpath}` : ""}${
    remainingQuery ? `?${remainingQuery}` : ""
  }`;
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  normalizeVercelRequestUrl(req);
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
