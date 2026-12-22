import "./lib/error-capture";

import firebaseConfig from "../firebase-applet-config.json";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

async function handleHealthCheck(): Promise<Response> {
  const { projectId, firestoreDatabaseId, authDomain } = firebaseConfig;
  if (!projectId || !firestoreDatabaseId) {
    return Response.json(
      { ok: false, error: "Firebase configuration is incomplete in firebase-applet-config.json" },
      { status: 500 },
    );
  }

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents/appSettings/default`;
    const res = await fetch(endpoint, {
      method: "GET",
      signal: AbortSignal.timeout(4000),
    });
    // 200 (public) or 401/403 (rules require auth) both verify Firestore database reachability.
    if (res.status === 404 && (await res.clone().text()).includes("does not exist")) {
      return Response.json(
        {
          ok: false,
          provider: "firebase",
          projectId,
          firestoreDatabaseId,
          error: `Firestore database "${firestoreDatabaseId}" was not found`,
        },
        { status: 500 },
      );
    }
    return Response.json({
      ok: true,
      status: "ok",
      provider: "firebase",
      projectId,
      firestoreDatabaseId,
      authDomain,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json(
      { ok: false, provider: "firebase", projectId, firestoreDatabaseId, error: message },
      { status: 500 },
    );
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const { pathname } = new URL(request.url);
      if (pathname === "/api/health" || pathname === "/api/health/") {
        return await handleHealthCheck();
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
