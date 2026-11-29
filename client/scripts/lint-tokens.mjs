import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const srcDir = path.join(clientDir, 'src');
const tokensFile = path.join(srcDir, 'styles', 'tokens.css');

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'stageshow' || entry.name === 'dist') continue;
      walk(full, files);
    } else if (/\.(tsx?|css|html)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

// 1. Collect all defined CSS custom properties from tokens.css and index.css
const definedVars = new Set();
const varDefRegex = /(--[a-zA-Z0-9-_]+)\s*:/g;

for (const cssPath of [tokensFile, path.join(srcDir, 'index.css')]) {
  if (!fs.existsSync(cssPath)) continue;
  const content = fs.readFileSync(cssPath, 'utf8');
  let match;
  while ((match = varDefRegex.exec(content)) !== null) {
    definedVars.add(match[1]);
  }
}

// 2. Scan files for unknown var(--...) and hardcoded colors
const filesToCheck = [
  path.join(clientDir, 'index.html'),
  ...walk(srcDir)
];

const errors = [];
const varUseRegex = /var\(\s*(--[a-zA-Z0-9-_]+)\s*(?:,[^)]+)?\)/g;
const arbColorRegex = /\b(?:bg|text|border|stroke|fill|ring|from|to|via|outline|decoration|accent|caret)-\[(?:#|rgba?\(|hsla?\()[^\]]+\]/g;
// Match 3, 6, or 8 hex digits preceded by quote, space, colon, or # in CSS/class/prop contexts
const hexColorRegex = /(?:^|[\s"'`:=(,])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const rgbColorRegex = /\brgba?\(\s*\d+/g;

for (const file of filesToCheck) {
  const rel = path.relative(clientDir, file).replace(/\\/g, '/');
  const isTokenSource = path.resolve(file) === path.resolve(tokensFile);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    // Check var() references everywhere
    let m;
    while ((m = varUseRegex.exec(line)) !== null) {
      if (!definedVars.has(m[1])) {
        errors.push(`${rel}:${lineNum}: Unknown CSS variable "${m[1]}"`);
      }
    }

    // Only tokens.css is permitted to hold raw hex/rgb/rgba values
    if (!isTokenSource) {
      while ((m = arbColorRegex.exec(line)) !== null) {
        errors.push(`${rel}:${lineNum}: Arbitrary color class "${m[0]}" is forbidden; use a semantic token`);
      }
      while ((m = hexColorRegex.exec(line)) !== null) {
        errors.push(`${rel}:${lineNum}: Hardcoded hex color "${m[0].trim()}" is forbidden outside tokens.css`);
      }
      while ((m = rgbColorRegex.exec(line)) !== null) {
        errors.push(`${rel}:${lineNum}: Hardcoded rgb/rgba color is forbidden outside tokens.css`);
      }
    }
  });
}

if (errors.length > 0) {
  console.error(`\nToken lint failed with ${errors.length} error(s):\n`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  console.error('');
  process.exit(1);
} else {
  console.log(`Token lint passed (${filesToCheck.length} files checked, ${definedVars.size} tokens defined).`);
}
