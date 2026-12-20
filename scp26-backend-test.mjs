import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const results = [];
const envFile = ".env.local";

function log(name, status, detail = "") {
  results.push({ name, status, detail });
  const color = status === "PASS" ? "\x1b[32m" :
                status === "FAIL" ? "\x1b[31m" : "\x1b[33m";
  console.log(`${color}[${status}]\x1b[0m ${name}${detail ? " - " + detail : ""}`);
}

function loadEnv() {
  if (!fs.existsSync(envFile)) return;

  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([\w]+)\s*=\s*(.*)\s*$/);
    if (!match || match[1].startsWith("#")) continue;

    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (value) {
      if (process.env[match[1]] === undefined) process.env[match[1]] = value;
    }
  }
}

async function main() {
  console.log("\n========== SCP-26 BACKEND SECURITY TEST ==========\n");

  loadEnv();

  const url = (process.env.VITE_SUPABASE_URL || "").replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
              process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    log("Supabase configuration", "FAIL", "URL or publishable key missing");
    return;
  }

  let supabase;

  try {
    supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    const cleanUrl = url.replace(/\/+$/, "");
    const authUrl = `${cleanUrl}/auth/v1/settings`;

    const authResponse = await fetch(authUrl, {
      method: "GET",
      headers: {
        apikey: key,
        Accept: "application/json"
      }
    });

    const authBody = await authResponse.text();

    if (authResponse.ok) {
      log("Supabase Auth API", "PASS",
          `Settings endpoint reachable (HTTP ${authResponse.status})`);
    } else {
      log("Supabase Auth API", "FAIL",
          `HTTP ${authResponse.status}; response: ${authBody.slice(0, 250)}`);
    }
  } catch (e) {
    log("Supabase connection", "FAIL", e.message);
    return;
  }

  // 1. API table availability checks (READ ONLY)
  console.log("\n--- DATABASE API CHECKS ---");

  for (const table of [
    "profiles",
    "internships",
    "internship_skills",
    "skills",
    "career_paths"
  ]) {
    try {
      const endpoint = `${url}/rest/v1/${table}?select=*&limit=0`;

      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Accept: "application/json",
          Prefer: "count=exact"
        }
      });

      const body = await response.text();

      if (response.ok) {
        log(`Table API: ${table}`, "PASS",
            `Read endpoint accepted (HTTP ${response.status})`);
      } else if (
        table === "internship_skills" &&
        response.status === 401 &&
        body.includes("42501") &&
        body.toLowerCase().includes("permission denied")
      ) {
        log("Table API: internship_skills anonymous access", "PASS",
            "Anonymous access correctly denied; authenticated access must be verified separately.");
      } else {
        let diagnostic = body;

        try {
          const parsed = JSON.parse(body);
          diagnostic = [
            parsed.code,
            parsed.message,
            parsed.details,
            parsed.hint
          ].filter(Boolean).join(" | ");
        } catch {}

        log(`Table API: ${table}`, "FAIL",
            `HTTP ${response.status}: ${diagnostic.slice(0, 500) || "No error details returned"}`);
      }
    } catch (e) {
      log(`Table API: ${table}`, "FAIL",
          `Request error: ${e.message || String(e)}`);
    }
  }

  // 2. Admin and Student authentication and role checks
  console.log("\n--- AUTHENTICATION AND ROLE CHECKS ---");

  async function checkAccount(label, emailName, passwordName, expectedRole) {
    const email = process.env[emailName];
    const password = process.env[passwordName];

    if (!email || !password) {
      log(`${label} login and role`, "BLOCKED", "Test credentials not configured");
      return;
    }

    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error || !data.user) {
        log(`${label} login`, "FAIL", error?.message || "No user returned");
        return;
      }

      log(`${label} login`, "PASS");

      const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        log(`${label} profile role`, "FAIL", profileError.message);
      } else if (!profile) {
        log(`${label} profile role`, "FAIL", "Profile not found");
      } else {
        const role = String(
          profile.role ?? profile.user_role ?? ""
        ).toLowerCase();

        if (role === expectedRole || 
            (expectedRole === "admin" && role === "administrator")) {
          log(`${label} role verification`, "PASS", `Expected ${expectedRole}`);
        } else {
          log(`${label} role verification`, "FAIL",
              `Expected ${expectedRole}; received ${role || "unknown"}`);
        }
      }

      await client.auth.signOut();
    } catch (e) {
      log(`${label} authentication`, "FAIL", e.message);
    }
  }

  await checkAccount(
    "Admin",
    "SCP26_ADMIN_EMAIL",
    "SCP26_ADMIN_PASSWORD",
    "admin"
  );

  await checkAccount(
    "Student",
    "SCP26_STUDENT_EMAIL",
    "SCP26_STUDENT_PASSWORD",
    "student"
  );

  // 3. PostgreSQL live security metadata inspection (READ ONLY)
  console.log("\n--- LIVE POSTGRESQL SECURITY INSPECTION ---");

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    log("Live PostgreSQL RLS inspection", "BLOCKED",
        "DATABASE_URL is not configured");
  } else {
    const sql = `
BEGIN READ ONLY;

SELECT
  'RLS' AS check_type,
  c.relname AS object_name,
  CASE WHEN c.relrowsecurity THEN 'ENABLED' ELSE 'DISABLED' END AS status,
  '' AS details
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
    'profiles',
    'internships',
    'internship_skills',
    'skills',
    'career_paths',
    'technical_skills',
    'career_roadmaps',
    'learning_steps',
    'learning_resources'
  )

UNION ALL

SELECT
  'POLICY',
  tablename,
  policyname,
  CONCAT('command=', cmd, '; roles=', roles::text,
         '; using=', COALESCE(qual, ''),
         '; check=', COALESCE(with_check, ''))
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles',
    'internships',
    'internship_skills',
    'skills',
    'career_paths',
    'technical_skills',
    'career_roadmaps',
    'learning_steps',
    'learning_resources'
  )

UNION ALL

SELECT
  'TRIGGER',
  c.relname,
  t.tgname,
  pg_get_triggerdef(t.oid)
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND NOT t.tgisinternal
  AND c.relname = 'profiles';

COMMIT;
`;

    try {
      const output = execFileSync(
        "psql",
        [databaseUrl, "-X", "-v", "ON_ERROR_STOP=1", "-A", "-F", "\t", "-c", sql],
        { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
      );

      console.log("\n--- DATABASE SECURITY METADATA ---\n");
      console.log(output);

      if (output.includes("RLS\t")) {
        log("Live PostgreSQL metadata query", "PASS");
      } else {
        log("Live PostgreSQL metadata query", "BLOCKED",
            "No matching public tables returned");
      }

      const rlsLines = output.split(/\r?\n/).filter(x => x.startsWith("RLS\t"));
      const disabled = rlsLines.filter(x => x.includes("\tDISABLED\t"));

      if (disabled.length) {
        log("RLS enabled status", "FAIL",
            `RLS disabled on: ${disabled.map(x => x.split("\t")[1]).join(", ")}`);
      } else if (rlsLines.length) {
        log("RLS enabled status", "PASS",
            `${rlsLines.length} matching tables have RLS enabled`);
      }

    } catch (e) {
      log("Live PostgreSQL metadata query", "FAIL",
          (e.stderr?.toString() || e.message).slice(0, 700));
    }
  }

  // 4. Final summary
  console.log("\n========== SCP-26 TEST SUMMARY ==========");

  const passed = results.filter(x => x.status === "PASS").length;
  const failed = results.filter(x => x.status === "FAIL").length;
  const blocked = results.filter(x => x.status === "BLOCKED").length;

  console.log(`PASS    : ${passed}`);
  console.log(`FAIL    : ${failed}`);
  console.log(`BLOCKED : ${blocked}`);

  const report = {
    project: "Smart CareerPath",
    story: "SCP-26",
    generatedAt: new Date().toISOString(),
    readOnly: true,
    summary: { passed, failed, blocked },
    results
  };

  fs.writeFileSync(
    "SCP26_BACKEND_TEST_REPORT.json",
    JSON.stringify(report, null, 2),
    "utf8"
  );

  console.log("\nReport saved: SCP26_BACKEND_TEST_REPORT.json");
  console.log("============================================\n");
}

main().catch(error => {
  console.error("\n[FATAL]", error.message);
  process.exitCode = 1;
});
