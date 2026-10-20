const fs = require('fs');
const content = fs.readFileSync('src/lib/api.ts', 'utf8');
const lines = content.split('\n');

// Find all export async function or export function
const functions = [];
let i = 0;
while (i < lines.length) {
  const line = lines[i];
  const fnMatch = line.match(/^export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([\s\S]*?)(?:\)\s*:\s*Promise<([\s\S]*?)>|\)\s*\{|\)\s*$)/);
  if (fnMatch) {
    const fnName = fnMatch[1];
    let params = fnMatch[2] || '';
    let returnType = fnMatch[3] || '';
    
    // Read till closing brace of signature if multi-line
    let k = i;
    while (!lines[k].includes('{') && k < lines.length - 1) {
      k++;
      params += ' ' + lines[k];
    }
    
    // Read function body until matching end brace
    let braceCount = 0;
    let bodyLines = [];
    let started = false;
    for (let j = k; j < lines.length; j++) {
      const l = lines[j];
      for (const ch of l) {
        if (ch === '{') { braceCount++; started = true; }
        else if (ch === '}') { braceCount--; }
      }
      bodyLines.push(l);
      if (started && braceCount === 0) {
        i = j;
        break;
      }
    }

    // Find doc before function
    let doc = '';
    for (let d = fnMatch.index ? i - 1 : i - bodyLines.length; d >= Math.max(0, i - bodyLines.length - 20); d--) {
      if (lines[d] && lines[d].includes('*/')) {
        let docLines = [];
        for (let dd = d; dd >= Math.max(0, d - 15); dd--) {
          docLines.unshift(lines[dd]);
          if (lines[dd].includes('/**')) break;
        }
        doc = docLines.join('\n').replace(/\/\*\*|\*\/|\*/g, '').replace(/[ \t]+/g, ' ').trim();
        break;
      }
    }

    functions.push({
      name: fnName,
      params: params.replace(/\s+/g, ' ').replace(/\{.*/, '').trim(),
      returnType: returnType.replace(/\s+/g, ' ').trim(),
      body: bodyLines.join('\n'),
      doc
    });
  }
  i++;
}

console.log(`Found ${functions.length} functions.`);

const catalog = [];
for (const fn of functions) {
  // If helper
  if (['getAccessToken', 'getStoredToken', 'setStoredAuth', 'clearStoredAuth', 'authFetch', 'shouldUseDemoMode', 'getDemoModeMessage', 'useDemoMode', 'demoResponse'].includes(fn.name)) {
    continue;
  }

  // Find fetch/authFetch calls
  const fetchRegex = /(?:authFetch|fetch)\s*\(\s*(?:getApiUrl\s*\(\s*)?([`'"][^`'"]+[`'"])/g;
  const calls = [...fn.body.matchAll(fetchRegex)];

  // Method
  let method = 'GET';
  const methodMatch = fn.body.match(/method:\s*['"]([A-Z]+)['"]/);
  if (methodMatch) method = methodMatch[1];

  // Doc method & url
  const docMatch = fn.doc.match(/\b(GET|POST|PUT|PATCH|DELETE)\s+([\/A-Za-z0-9_\-:{}\?\$\.\`\']+)/);
  let endpoint = null;
  if (docMatch) {
    method = docMatch[1];
    endpoint = docMatch[2];
  }

  if (calls.length > 0) {
    endpoint = calls[0][1].replace(/[`'"]/g, '');
  }

  if (!endpoint) continue;

  // Clean endpoint
  let cleanEndpoint = endpoint
    .replace(/\${encodeURIComponent\(([^)]+)\)\}/g, ':$1')
    .replace(/\${([^}]+)}/g, ':$1')
    .replace(/\?.*$/, '');

  // Extract query params if template string has ?
  let queryParams = [];
  if (endpoint.includes('?') || fn.body.includes('URLSearchParams')) {
    const qMatches = [...fn.body.matchAll(/search\.set\s*\(\s*['"]([^'"]+)['"]/g)];
    queryParams = qMatches.map(m => m[1]);
  }

  // Extract body
  let requestBody = null;
  if (fn.body.includes('body: JSON.stringify(')) {
    const bm = fn.body.match(/body:\s*JSON\.stringify\s*\(([\s\S]*?)\)/);
    if (bm) requestBody = bm[1].replace(/\s+/g, ' ').trim();
  } else if (fn.body.includes('new FormData()')) {
    requestBody = 'FormData (multipart/form-data)';
  }

  catalog.push({
    name: fn.name,
    method,
    rawEndpoint: endpoint,
    endpoint: cleanEndpoint,
    queryParams,
    requestBody,
    doc: fn.doc
  });
}

console.log(`Extracted ${catalog.length} API endpoints.`);
fs.writeFileSync('fe_api_catalog.json', JSON.stringify(catalog, null, 2));

// Summary output
catalog.forEach((item, index) => {
  console.log(`${(index + 1).toString().padStart(2, ' ')}. [${item.method.padEnd(6)}] ${item.endpoint.padEnd(45)} (${item.name})`);
});
