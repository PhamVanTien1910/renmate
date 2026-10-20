const fs = require('fs');

const content = fs.readFileSync('src/lib/api.ts', 'utf8');

// Find all occurrences of URL patterns in api.ts
// E.g. getApiUrl('/...'), authFetch('/...'), fetch(getApiUrl('...'))
const lines = content.split('\n');

const endpoints = [];
let currentFn = null;
let currentDoc = '';

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Track JSDoc
  if (line.trim().startsWith('/**')) {
    let docArr = [];
    while (i < lines.length && !lines[i].includes('*/')) {
      docArr.push(lines[i]);
      i++;
    }
    if (i < lines.length) docArr.push(lines[i]);
    currentDoc = docArr.join(' ').replace(/\/\*\*|\*\/|\*/g, '').replace(/\s+/g, ' ').trim();
  }

  const fnMatch = line.match(/^export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
  if (fnMatch) {
    currentFn = {
      name: fnMatch[1],
      params: fnMatch[2].trim(),
      doc: currentDoc,
      line: i + 1,
      calls: []
    };
    currentDoc = '';
  }

  const callMatch = line.match(/(?:authFetch|fetch)\s*\(\s*(?:getApiUrl\s*\(\s*)?([`'"][^`'"]+[`'"])/);
  if (callMatch && currentFn) {
    // Look ahead 10 lines for method
    let method = 'GET';
    for (let k = i; k < Math.min(lines.length, i + 12); k++) {
      const meth = lines[k].match(/method:\s*['"]([A-Z]+)['"]/);
      if (meth) {
        method = meth[1];
        break;
      }
    }
    currentFn.calls.push({
      url: callMatch[1].replace(/[`'"]/g, ''),
      method
    });
  }
  
  if (line.trim() === '}' && currentFn) {
    if (currentFn.calls.length > 0 || currentFn.doc.match(/GET|POST|PUT|PATCH|DELETE/)) {
      endpoints.push(currentFn);
    }
    currentFn = null;
  }
}

console.log(`Parsed ${endpoints.length} API functions from api.ts`);

const finalMap = [];
for (const item of endpoints) {
  let docMethod = null;
  let docUrl = null;
  const docMatch = item.doc.match(/\b(GET|POST|PUT|PATCH|DELETE)\s+([\/A-Za-z0-9_\-:{}\?\$\.\`\']+)/);
  if (docMatch) {
    docMethod = docMatch[1];
    docUrl = docMatch[2];
  }

  if (item.calls.length > 0) {
    for (const c of item.calls) {
      finalMap.push({
        functionName: item.name,
        params: item.params,
        method: docMethod || c.method,
        url: c.url,
        doc: item.doc
      });
    }
  } else if (docUrl) {
    finalMap.push({
      functionName: item.name,
      params: item.params,
      method: docMethod || 'GET',
      url: docUrl,
      doc: item.doc
    });
  }
}

fs.writeFileSync('all_endpoints_detailed.json', JSON.stringify(finalMap, null, 2));

// Summary by module
const modules = {};
for (const e of finalMap) {
  let cleanUrl = e.url.replace(/^\//, '');
  let mod = cleanUrl.split('/')[0].split('?')[0];
  if (!modules[mod]) modules[mod] = [];
  modules[mod].push(e);
}

for (const [m, eps] of Object.entries(modules)) {
  console.log(`\nModule [${m}] (${eps.length} APIs):`);
  for (const ep of eps) {
    console.log(`  ${ep.method.padEnd(6)} ${ep.url.padEnd(50)} -> ${ep.functionName}`);
  }
}
