const fs = require('fs');
const content = fs.readFileSync('src/lib/api.ts', 'utf8');

// Match all export (async) function
const matches = [...content.matchAll(/export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([\s\S]*?)\)(?:\s*:\s*Promise<[\s\S]*?>)?\s*\{/g)];

const functions = [];
for (let i = 0; i < matches.length; i++) {
  const current = matches[i];
  const next = matches[i + 1];
  
  const fnName = current[1];
  const params = current[2].replace(/\s+/g, ' ').trim();
  const startIndex = current.index;
  const endIndex = next ? next.index : content.length;
  
  const fnBlock = content.substring(startIndex, endIndex);

  // Get doc comment before startIndex
  const beforeContent = content.substring(Math.max(0, startIndex - 500), startIndex);
  const docMatch = beforeContent.match(/\/\*\*([\s\S]*?)\*\/\s*$/);
  const doc = docMatch ? docMatch[1].replace(/\r?\n\s*\*\s?/g, ' ').trim() : '';

  // Extract endpoints
  const fetchCalls = [...fnBlock.matchAll(/(?:authFetch|fetch)\s*\(\s*(?:getApiUrl\s*\(\s*)?([`'"][^`'"]+[`'"])/g)];
  
  // Extract method
  const methodMatch = fnBlock.match(/method:\s*['"]([A-Z]+)['"]/);
  let method = methodMatch ? methodMatch[1] : 'GET';

  // Check doc for HTTP method / endpoint
  const docHttpMatch = doc.match(/\b(GET|POST|PUT|PATCH|DELETE)\s+([\/A-Za-z0-9_\-:{}\?\$\.\`\']+)/);
  if (docHttpMatch) {
    method = docHttpMatch[1];
  }

  let endpoint = null;
  if (fetchCalls.length > 0) {
    endpoint = fetchCalls[0][1].replace(/[`'"]/g, '');
  } else if (docHttpMatch) {
    endpoint = docHttpMatch[2];
  }

  // Check request body
  let bodyDesc = null;
  const jsonBodyMatch = fnBlock.match(/body:\s*JSON\.stringify\s*\(([\s\S]*?)\)/);
  if (jsonBodyMatch) {
    bodyDesc = jsonBodyMatch[1].replace(/\s+/g, ' ').trim();
  } else if (fnBlock.includes('FormData')) {
    bodyDesc = 'FormData (multipart/form-data)';
  }

  functions.push({
    name: fnName,
    params,
    method,
    endpoint,
    bodyDesc,
    doc
  });
}

console.log(`Successfully parsed ${functions.length} functions.`);

// Filter helper functions
const apiEndpoints = functions.filter(f => f.endpoint && !['getAccessToken', 'getStoredToken', 'setStoredAuth', 'clearStoredAuth', 'authFetch', 'shouldUseDemoMode', 'useDemoMode', 'getDemoModeMessage', 'demoResponse'].includes(f.name));

console.log(`API Endpoints count: ${apiEndpoints.length}`);

// Group by feature/domain
const categories = {
  '1. Auth & Người dùng': [],
  '2. Hồ sơ lối sống & Tiện ích': [],
  '3. Bất động sản, Phòng trọ & Chủ nhà (Rentals & Rooms)': [],
  '4. Tìm kiếm & Đề xuất (AI Multimodal & Voice Search)': [],
  '5. Yêu thích & Tương tác (Favorites & Interactions)': [],
  '6. Đặt cọc & Lịch sử phòng thuê (Preorders & Bookings)': [],
  '7. Tìm & Ghép bạn cùng phòng (Roommate Matching)': [],
  '8. Ví tiền & Thanh toán PayOS (Wallet & Payments)': [],
  '9. Gói VIP (VIP Packages & Upgrades)': [],
  '10. Đánh giá & Phản hồi (Reviews & Feedback)': [],
  '11. Báo cáo & Kiểm duyệt (Reports & Moderation)': [],
  '12. Tin nhắn & Chat Realtime (Messages & Socket)': [],
  '13. Thông báo (Notifications)': [],
  '14. Tin tức & Blog (Blogs)': [],
  '15. Tiện ích & Upload (Upload & Public Meta)': []
};

for (const api of apiEndpoints) {
  let ep = api.endpoint;
  let name = api.name.toLowerCase();
  
  if (ep.startsWith('/auth') || name.includes('auth') || name.includes('password') || name.includes('login') || name.includes('register')) {
    if (ep.includes('lifestyle') || ep.includes('preference')) {
      categories['2. Hồ sơ lối sống & Tiện ích'].push(api);
    } else {
      categories['1. Auth & Người dùng'].push(api);
    }
  } else if (ep.startsWith('/lifestyle') || ep.startsWith('/preference')) {
    categories['2. Hồ sơ lối sống & Tiện ích'].push(api);
  } else if (ep.startsWith('/search') || name.includes('search') || name.includes('recommend') || name.includes('transcribe')) {
    categories['4. Tìm kiếm & Đề xuất (AI Multimodal & Voice Search)'].push(api);
  } else if (ep.startsWith('/favorites') || ep.startsWith('/interactions') || name.includes('favorite') || name.includes('interaction')) {
    categories['5. Yêu thích & Tương tác (Favorites & Interactions)'].push(api);
  } else if (ep.startsWith('/preorders') || ep.includes('booking') || name.includes('preorder') || name.includes('booking')) {
    categories['6. Đặt cọc & Lịch sử phòng thuê (Preorders & Bookings)'].push(api);
  } else if (ep.startsWith('/roommate') || name.includes('roommate')) {
    categories['7. Tìm & Ghép bạn cùng phòng (Roommate Matching)'].push(api);
  } else if (ep.startsWith('/wallet') || name.includes('wallet')) {
    categories['8. Ví tiền & Thanh toán PayOS (Wallet & Payments)'].push(api);
  } else if (ep.startsWith('/vip') || name.includes('vip')) {
    categories['9. Gói VIP (VIP Packages & Upgrades)'].push(api);
  } else if (ep.startsWith('/feedback') || ep.startsWith('/tenant-reviews') || name.includes('review') || name.includes('feedback') || name.includes('rating')) {
    categories['10. Đánh giá & Phản hồi (Reviews & Feedback)'].push(api);
  } else if (ep.startsWith('/reports') || ep.includes('moderation') || name.includes('report') || name.includes('moderation')) {
    categories['11. Báo cáo & Kiểm duyệt (Reports & Moderation)'].push(api);
  } else if (ep.startsWith('/messages') || name.includes('message') || name.includes('conversation') || name.includes('thread')) {
    categories['12. Tin nhắn & Chat Realtime (Messages & Socket)'].push(api);
  } else if (ep.startsWith('/notifications') || name.includes('notification')) {
    categories['13. Thông báo (Notifications)'].push(api);
  } else if (ep.startsWith('/blogs') || name.includes('blog')) {
    categories['14. Tin tức & Blog (Blogs)'].push(api);
  } else if (ep.startsWith('/upload') || ep.startsWith('/public') || name.includes('upload')) {
    categories['15. Tiện ích & Upload (Upload & Public Meta)'].push(api);
  } else if (ep.startsWith('/rentals') || ep.startsWith('/rooms') || name.includes('rental') || name.includes('room')) {
    categories['3. Bất động sản, Phòng trọ & Chủ nhà (Rentals & Rooms)'].push(api);
  } else {
    categories['15. Tiện ích & Upload (Upload & Public Meta)'].push(api);
  }
}

for (const [cat, apis] of Object.entries(categories)) {
  console.log(`\n=================== ${cat} (${apis.length} APIs) ===================`);
  for (const a of apis) {
    const cleanUrl = a.endpoint.replace(/\${encodeURIComponent\(([^)]+)\)\}/g, ':$1').replace(/\${([^}]+)}/g, ':$1');
    console.log(`${a.method.padEnd(7)} ${cleanUrl.padEnd(55)} | ${a.name}`);
  }
}

fs.writeFileSync('fe_categorized_apis.json', JSON.stringify(categories, null, 2));
