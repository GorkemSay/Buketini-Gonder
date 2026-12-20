import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const CONTENT_SKIP_FILES = new Set([
  'scripts/check-public-safety.mjs',
  'package-lock.json'
]);

const FORBIDDEN_PATH_RULES = [
  {
    name: 'cloudflare-wrangler-config',
    test: (normPath) => {
      const base = path.posix.basename(normPath).toLowerCase();
      return (
        /^wrangler(?:\..+)?\.(?:toml|json|jsonc)$/.test(base) ||
        /(?:^|\/)\.(?:wrangler|cloudflare)(?:\/|$)/i.test(normPath)
      );
    }
  },
  {
    name: 'env-or-dev-vars-file',
    test: (normPath) => {
      const base = path.posix.basename(normPath);
      if (base === '.env.example') {
        return false;
      }
      return /^\.env(?:\..+)?$/.test(base) || /^\.dev\.vars(?:\..+)?$/.test(base);
    }
  },
  {
    name: 'private-key-or-cert-file',
    test: (normPath) => /\.(?:pem|key|p12|pfx|cert)$/i.test(normPath)
  },
  {
    name: 'local-database-file',
    test: (normPath) =>
      /\.(?:sqlite|sqlite3|db)$/i.test(normPath) || /(?:^|\/)\.local-db(?:\/|$)/i.test(normPath)
  },
  {
    name: 'private-deployment-file',
    test: (normPath) => {
      const base = path.posix.basename(normPath);
      return /^deploy\.local\..+$/i.test(base) || base === 'DEPLOYMENT_PRIVATE_GUIDE.md';
    }
  }
];

const FORBIDDEN_CONTENT_RULES = [
  {
    name: 'pem-private-key',
    pattern: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/
  },
  {
    name: 'cloudflare-resource-id',
    pattern: /(?:account_id|database_id|d1_database_id|kv_namespace_id|namespace_id|r2_bucket_id|zone_id)\s*[:=]\s*["']?[a-f0-9-]{20,}["']?/i
  },
  {
    name: 'cloudflare-env-secret-or-id',
    pattern: /(?:CLOUDFLARE_ACCOUNT_ID|CLOUDFLARE_API_TOKEN|CF_API_TOKEN|CF_ACCOUNT_ID|D1_DATABASE_ID)\s*[:=]\s*["']?[A-Za-z0-9._-]{12,}["']?/
  },
  {
    name: 'wrangler-binding-block',
    pattern: /\[\[(?:d1_databases|kv_namespaces|r2_buckets)\]\]/
  },
  {
    name: 'turnstile-key',
    pattern: /0x4AAAAAAA[A-Za-z0-9_-]{12,}|TURNSTILE_SECRET_KEY\s*[:=]\s*["']?[A-Za-z0-9_-]{16,}["']?/
  },
  {
    name: 'github-token',
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/
  },
  {
    name: 'google-api-or-oauth-secret',
    pattern: /\b(?:AIza[0-9A-Za-z_-]{35}|GOCSPX-[A-Za-z0-9_-]{20,})\b/
  },
  {
    name: 'payment-api-or-webhook-secret',
    pattern: /\b(?:(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{16,}|whsec_[0-9A-Za-z]{16,})\b/
  },
  {
    name: 'aws-access-key-id',
    pattern: /\bAKIA[0-9A-Z]{16}\b/
  },
  {
    name: 'secret-env-assignment',
    pattern: /(?:SESSION_SECRET|GOOGLE_CLIENT_SECRET|APPLE_PRIVATE_KEY|PAYMENT_API_KEY|PAYMENT_SECRET_KEY|PAYMENT_WEBHOOK_SECRET)\s*[:=]\s*["']?(?!replace_|your_|example|changeme|dummy)[A-Za-z0-9+/=._-]{12,}["']?/
  }
];

function normalizePath(relPath) {
  return relPath.replace(/\\/g, '/').replace(/^\.\//, '');
}

export function checkFilePath(relPath) {
  const normPath = normalizePath(relPath);
  const violations = [];
  for (const rule of FORBIDDEN_PATH_RULES) {
    if (rule.test(normPath)) {
      violations.push({ file: normPath, line: 0, rule: rule.name });
    }
  }
  return violations;
}

export function checkFileContent(relPath, content) {
  const normPath = normalizePath(relPath);
  if (CONTENT_SKIP_FILES.has(normPath) || content.includes('\0')) {
    return [];
  }

  const violations = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const rule of FORBIDDEN_CONTENT_RULES) {
      if (rule.pattern.test(line)) {
        violations.push({ file: normPath, line: i + 1, rule: rule.name });
      }
    }
  }
  return violations;
}

function collectCandidateFiles() {
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
  const staged = execFileSync(
    'git',
    ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'],
    { encoding: 'utf8' }
  );

  const unique = new Set();
  for (const raw of [tracked, staged]) {
    for (const entry of raw.split('\0')) {
      if (entry) {
        unique.add(normalizePath(entry));
      }
    }
  }
  return [...unique].sort();
}

export function runPublicSafetyCheck() {
  const files = collectCandidateFiles();
  const violations = [];

  for (const relPath of files) {
    violations.push(...checkFilePath(relPath));
    const absPath = path.resolve(process.cwd(), relPath);
    if (!existsSync(absPath)) {
      continue;
    }
    const content = readFileSync(absPath, 'utf8');
    violations.push(...checkFileContent(relPath, content));
  }

  if (violations.length > 0) {
    console.error(`Public safety check failed (${violations.length} violation(s)):`);
    for (const v of violations) {
      const location = v.line > 0 ? `${v.file}:${v.line}` : v.file;
      console.error(`  - ${location} [${v.rule}]`);
    }
    return 1;
  }

  console.log(`Public safety check passed (${files.length} files scanned).`);
  return 0;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  process.exitCode = runPublicSafetyCheck();
}
