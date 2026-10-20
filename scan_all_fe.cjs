const fs = require('fs');
const path = require('path');

function getFiles(dir, exts = ['.ts', '.tsx', '.js', '.jsx']) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    if (file === 'node_modules' || file === '.git' || file === 'dist' || file === 'build') continue;
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(fullPath, exts));
    } else {
      const ext = path.extname(file);
      if (exts.includes(ext)) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

const allSrcFiles = getFiles('src');

// 1. Check all imports from '@/lib/api' or '../lib/api'
const importedApiFns = new Map();
const directFetchCalls = [];
const axiosCalls = [];
const socketCalls = [];
const supabaseCalls = [];

for (const file of allSrcFiles) {
  const content = fs.readFileSync(file, 'utf8');
  
  // Imports from api
  const importMatches = [...content.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"][^'"]*\/lib\/api['"]/g)];
  for (const m of importMatches) {
    const fns = m[1].split(',').map(s => s.trim().replace(/^type\s+/, '')).filter(Boolean);
    for (const f of fns) {
      if (!importedApiFns.has(f)) importedApiFns.set(f, []);
      importedApiFns.get(f).push(path.relative('src', file));
    }
  }

  // Direct fetch calls not in api.ts
  if (!file.includes('api.ts') && !file.includes('api-config.ts')) {
    const directFetches = [...content.matchAll(/fetch\s*\(\s*([`'"][^`'"]+[`'"])/g)];
    for (const df of directFetches) {
      directFetchCalls.push({ file: path.relative('src', file), url: df[1] });
    }
    
    // axios
    const axiosMatch = [...content.matchAll(/axios\s*\.\s*(get|post|put|delete|patch)\s*\(\s*([`'"][^`'"]+[`'"])/g)];
    for (const ax of axiosMatch) {
      axiosCalls.push({ file: path.relative('src', file), method: ax[1].toUpperCase(), url: ax[2] });
    }
  }

  // Socket
  if (content.includes('socket.on') || content.includes('socket.emit')) {
    const onMatches = [...content.matchAll(/socket\.on\s*\(\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
    const emitMatches = [...content.matchAll(/socket\.emit\s*\(\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
    if (onMatches.length || emitMatches.length) {
      socketCalls.push({ file: path.relative('src', file), on: onMatches, emit: emitMatches });
    }
  }

  // Supabase
  if (content.includes('supabase.')) {
    const sbMatches = [...content.matchAll(/supabase\s*\.\s*([a-zA-Z0-9_\.]+)/g)].map(m => m[1]);
    if (sbMatches.length) {
      supabaseCalls.push({ file: path.relative('src', file), calls: sbMatches });
    }
  }
}

console.log('--- Imported API functions across FE ---');
console.log(`Total unique functions imported: ${importedApiFns.size}`);
for (const [fn, files] of importedApiFns.entries()) {
  console.log(`  ${fn} (used in ${files.length} files)`);
}

console.log('\n--- Direct fetch calls outside api.ts ---');
console.log(directFetchCalls);

console.log('\n--- Axios calls outside api.ts ---');
console.log(axiosCalls);

console.log('\n--- Socket usage ---');
console.log(socketCalls);

fs.writeFileSync('fe_analysis.json', JSON.stringify({
  importedApiFns: Object.fromEntries(importedApiFns),
  directFetchCalls,
  axiosCalls,
  socketCalls,
  supabaseCalls
}, null, 2));
