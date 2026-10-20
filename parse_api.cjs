const fs = require('fs');
const content = fs.readFileSync('src/lib/api.ts', 'utf8');

// Match every export async function or export function
const lines = content.split('\n');
const functions = [];
let currentFn = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const fnMatch = line.match(/^export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
  if (fnMatch) {
    if (currentFn) {
      functions.push(currentFn);
    }
    currentFn = {
      name: fnMatch[1],
      params: fnMatch[2].trim(),
      startLine: i + 1,
      lines: [line],
      doc: ''
    };
    // check lines before for doc
    for (let j = i - 1; j >= Math.max(0, i - 15); j--) {
      if (lines[j].includes('*/')) {
        let docLines = [];
        for (let k = j; k >= Math.max(0, j - 15); k--) {
          docLines.unshift(lines[k]);
          if (lines[k].includes('/**')) break;
        }
        currentFn.doc = docLines.join(' ').replace(/\/\*\*|\*\/|\*/g, '').replace(/\s+/g, ' ').trim();
        break;
      }
    }
  } else if (currentFn) {
    currentFn.lines.push(line);
  }
}
if (currentFn) functions.push(currentFn);

console.log(`Total exported functions found: ${functions.length}`);

const report = [];
for (const fn of functions) {
  const body = fn.lines.join('\n');
  
  // Find endpoints
  const fetchMatches = [...body.matchAll(/(?:authFetch|fetch)\s*\(\s*(?:getApiUrl\s*\(\s*)?([`'"][^`'"]+[`'"])/g)];
  const methodMatch = body.match(/method:\s*['"]([A-Z]+)['"]/);
  
  let method = methodMatch ? methodMatch[1] : 'GET';
  
  // Check doc for method and url hint
  const docMatch = fn.doc.match(/\b(GET|POST|PUT|PATCH|DELETE)\s+([\/A-Za-z0-9_\-:{}\?\$\.\`\']+)/);
  if (docMatch) {
    method = docMatch[1];
  }

  let urls = fetchMatches.map(m => m[1].replace(/[`'"]/g, ''));
  if (urls.length === 0 && docMatch) {
    urls.push(docMatch[2]);
  }

  report.push({
    name: fn.name,
    method,
    endpoints: urls,
    doc: fn.doc,
    startLine: fn.startLine
  });
}

// Group by category based on endpoint or name
console.log(`Report generated with ${report.length} functions.`);
fs.writeFileSync('all_fe_api_functions.json', JSON.stringify(report, null, 2));

// Print all endpoints cleanly
const endpointsSummary = [];
for (const item of report) {
  if (item.endpoints.length > 0) {
    for (const ep of item.endpoints) {
      endpointsSummary.push({
        method: item.method,
        endpoint: ep,
        func: item.name,
        doc: item.doc
      });
    }
  } else {
    endpointsSummary.push({
      method: item.method,
      endpoint: '(helper/token)',
      func: item.name,
      doc: item.doc
    });
  }
}

console.log(`Total Endpoint calls found: ${endpointsSummary.length}`);
fs.writeFileSync('endpoints_summary.json', JSON.stringify(endpointsSummary, null, 2));
