const fs = require('fs');
const content = fs.readFileSync('src/app/features/admin/shared/admin-api.ts', 'utf8');

const matches = [...content.matchAll(/export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([\s\S]*?)\)/g)];

console.log(`Found ${matches.length} functions in admin-api.ts:`);
const apis = [];

for (let i = 0; i < matches.length; i++) {
  const current = matches[i];
  const next = matches[i + 1];
  const fnName = current[1];
  const params = current[2].replace(/\s+/g, ' ').trim();
  const block = content.substring(current.index, next ? next.index : content.length);

  const fetchCalls = [...block.matchAll(/(?:authFetch|fetch)\s*\(\s*(?:getApiUrl\s*\(\s*)?([`'"][^`'"]+[`'"])/g)];
  const methodMatch = block.match(/method:\s*['"]([A-Z]+)['"]/);
  let method = methodMatch ? methodMatch[1] : 'GET';
  let endpoint = fetchCalls.length > 0 ? fetchCalls[0][1].replace(/[`'"]/g, '') : 'DEMO/MOCK';

  apis.push({
    name: fnName,
    params,
    method,
    endpoint
  });
}

apis.forEach((a, i) => {
  console.log(`${(i+1).toString().padStart(2)}. [${a.method.padEnd(6)}] ${a.endpoint.padEnd(50)} -> ${a.name}`);
});

fs.writeFileSync('admin_apis.json', JSON.stringify(apis, null, 2));
