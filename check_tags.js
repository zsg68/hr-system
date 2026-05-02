const fs = require('fs');
const content = fs.readFileSync('/workspace/app-az4v2v98v9xd/src/pages/OrgDeptOverviewPage.tsx', 'utf8');
let stack = [];
const tagRegex = /<(\/?[a-zA-Z0-9]+)(?:\s+[^>]*?)?>/g;
let match;
const selfClosing = ['img', 'br', 'hr', 'input', 'meta', 'link'];
while ((match = tagRegex.exec(content)) !== null) {
  let tagFull = match[0];
  let tagName = match[1];
  if (tagFull.endsWith('/>')) continue;
  if (selfClosing.includes(tagName.toLowerCase())) continue;
  if (tagName.startsWith('/')) {
    const closingName = tagName.substring(1);
    if (stack.length === 0) {
      // console.log('Unexpected: ' + tagName);
    } else {
      const last = stack.pop();
      if (last !== closingName) {
        // console.log('Mismatched: ' + last + ' vs ' + closingName);
        stack.push(last);
      }
    }
  } else {
    stack.push(tagName);
  }
}
console.log(stack.join(','));
