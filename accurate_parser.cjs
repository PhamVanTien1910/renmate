const fs = require('fs');
const content = fs.readFileSync('src/lib/api.ts', 'utf8');

// Split content by "export async function " or "export function "
const parts = content.split(/\n(?=export\s+(?:async\s+)?function\s+)/);

const apis = [];

for (const part of parts) {
  const headerMatch = part.match(/^export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([\s\S]*?)\)(?:\s*:\s*Promise<([\s\S]*?)>)?\s*\{/);
  if (!headerMatch) continue;

  const fnName = headerMatch[1];
  const params = headerMatch[2].replace(/\s+/g, ' ').trim();
  const returnType = (headerMatch[3] || '').replace(/\s+/g, ' ').trim();

  // If helper, skip
  if (['getAccessToken', 'getStoredToken', 'setStoredAuth', 'clearStoredAuth', 'authFetch', 'shouldUseDemoMode', 'useDemoMode', 'getDemoModeMessage', 'demoResponse'].includes(fnName)) {
    continue;
  }

  // Find doc before or inside part
  let doc = '';
  const docMatch = part.match(/\/\*\*([\s\S]*?)\*\//);
  if (docMatch) {
    doc = docMatch[1].replace(/\r?\n\s*\*\s?/g, ' ').trim();
  }

  // Find all fetch/authFetch calls
  const fetchCalls = [...part.matchAll(/(?:authFetch|fetch)\s*\(\s*(?:getApiUrl\s*\(\s*)?([`'"][^`'"]+[`'"])/g)];
  
  // Find method
  let method = 'GET';
  const methodMatch = part.match(/method:\s*['"]([A-Z]+)['"]/);
  if (methodMatch) {
    method = methodMatch[1];
  } else if (part.includes('method:')) {
    const dynamicMethod = part.match(/method:\s*([A-Za-z0-9_]+)/);
    if (dynamicMethod) method = dynamicMethod[1];
  }

  // Check doc for METHOD /path
  const docMethodMatch = doc.match(/\b(GET|POST|PUT|PATCH|DELETE)\s+([\/A-Za-z0-9_\-:{}\?\$\.\`\']+)/);
  
  let endpoint = null;
  if (fetchCalls.length > 0) {
    endpoint = fetchCalls[0][1].replace(/[`'"]/g, '');
  } else if (docMethodMatch) {
    endpoint = docMethodMatch[2];
  }

  if (docMethodMatch && !methodMatch) {
    method = docMethodMatch[1];
  }

  apis.push({
    name: fnName,
    params,
    method,
    endpoint: endpoint || 'UNKNOWN',
    doc
  });
}

console.log(`Extracted total ${apis.length} API functions!`);
apis.forEach((a, i) => {
  console.log(`${(i + 1).toString().padStart(2, ' ')}. [${a.method.padEnd(6)}] ${a.endpoint.padEnd(55)} (${a.name})`);
});

fs.writeFileSync('all_apis_accurate.json', JSON.stringify(apis, null, 2));
