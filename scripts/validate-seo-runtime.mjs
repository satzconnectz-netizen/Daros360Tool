import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const reportPath = path.join(root, "public", "seo-build-report.json");
const nextCli = path.join(root, "node_modules", "next", "dist", "bin", "next");
const failures = [];
const checkedPages = [];
const endpointStatuses = {};
let notFoundStatus = 0;
let redirectsDetected = 0;

async function reservePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error(
      "Could not reserve a local port for the production smoke test.",
    );
  }
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return address.port;
}

async function waitForServer(child, url) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `The local Next.js production server exited with code ${child.exitCode}.`,
      );
    }
    try {
      const response = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(2_000),
      });
      await response.body?.cancel();
      if (response.status === 200) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error("The local Next.js production server did not become ready.");
}

async function requestStatus(baseUrl, route, expectedStatus) {
  const response = await fetch(new URL(route, baseUrl), {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
  const status = response.status;
  await response.body?.cancel();
  if (status >= 300 && status < 400) {
    redirectsDetected += 1;
    failures.push(`${route} unexpectedly redirected with HTTP ${status}.`);
  } else if (status !== expectedStatus) {
    failures.push(
      `${route} returned HTTP ${status}; expected HTTP ${expectedStatus}.`,
    );
  }
  return status;
}

async function stopServer(child) {
  const hasExited = () => child.exitCode !== null || child.signalCode !== null;
  const waitForExit = (timeoutMs) =>
    new Promise((resolve) => {
      if (hasExited()) {
        resolve(true);
        return;
      }
      const onExit = () => {
        clearTimeout(timer);
        resolve(true);
      };
      const timer = setTimeout(() => {
        child.removeListener("exit", onExit);
        resolve(false);
      }, timeoutMs);
      child.once("exit", onExit);
    });

  if (hasExited()) return;
  child.kill();
  if (await waitForExit(5_000)) return;
  if (!hasExited()) {
    child.kill("SIGKILL");
    if (!(await waitForExit(5_000))) {
      throw new Error("The local Next.js production server did not stop.");
    }
  }
}

let server;
try {
  const port = await reservePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(
    process.execPath,
    [nextCli, "start", "--hostname", "127.0.0.1", "--port", String(port)],
    {
      cwd: root,
      stdio: "ignore",
      windowsHide: true,
    },
  );

  await waitForServer(server, `${baseUrl}/`);
  for (const route of [
    "/",
    "/robots.txt",
    "/sitemap.xml",
    "/seo-report.json",
    "/seo-build-report.json",
  ]) {
    endpointStatuses[route] = await requestStatus(baseUrl, route, 200);
  }

  const sitemapResponse = await fetch(`${baseUrl}/sitemap.xml`, {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
  const sitemapXml = await sitemapResponse.text();
  const sitemapRoutes = [
    ...sitemapXml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi),
  ].map(([, location]) => new URL(location.trim()).pathname);
  for (let index = 0; index < sitemapRoutes.length; index += 8) {
    const batch = sitemapRoutes.slice(index, index + 8);
    checkedPages.push(
      ...(await Promise.all(
        batch.map(async (route) => {
          const status = await requestStatus(baseUrl, route, 200);
          return { path: route, status };
        }),
      )),
    );
  }

  notFoundStatus = await requestStatus(
    baseUrl,
    "/__seo-audit-expected-not-found__",
    404,
  );
} catch (error) {
  failures.push(
    error instanceof Error
      ? error.message
      : "The local production smoke test failed unexpectedly.",
  );
} finally {
  if (server) await stopServer(server);
}

const runtimeChecks = {
  scope: "Local next start production smoke test",
  sitemapPagesChecked: checkedPages.length,
  sitemapPagesWithUnexpectedStatus: checkedPages.filter(
    (page) => page.status !== 200,
  ).length,
  endpointStatuses,
  notFoundStatus,
  redirectsDetected,
  failures,
};

const report = JSON.parse(await readFile(reportPath, "utf8"));
report.runtimeChecks = runtimeChecks;
report.criticalErrors.push(...failures);
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

console.log(
  `SEO runtime smoke test: ${checkedPages.length} sitemap routes checked, 404 returned ${notFoundStatus}, ${failures.length} failure(s).`,
);
if (failures.length > 0) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
}
