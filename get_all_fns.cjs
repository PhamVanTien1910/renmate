const fs = require('fs');
const content = fs.readFileSync('src/lib/api.ts', 'utf8');
const fnRegex = /export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/g;
let m;
const list = [];
while ((m = fnRegex.exec(content)) !== null) {
  list.push({ name: m[1], params: m[2].trim() });
}
console.log('Total exported functions:', list.length);
list.forEach((f, idx) => console.log(`${idx + 1}. ${f.name}(${f.params})`));
