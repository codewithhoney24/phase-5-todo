const fs = require('fs');

// Read the file
const content = fs.readFileSync('D:\\Finance Todo AI Chatbot\\frontend\\app\\dashboard\\page.tsx', 'utf8');

// Count brackets
let braceCount = 0;      // {}
let parenCount = 0;      // ()
let bracketCount = 0;    // []

for (let i = 0; i < content.length; i++) {
  const char = content[i];

  // For simplicity, we're not handling strings in this basic check
  // which might lead to false positives if brackets appear in string literals
  if (char === '{') {
    braceCount++;
  } else if (char === '}') {
    braceCount--;
  } else if (char === '(') {
    parenCount++;
  } else if (char === ')') {
    parenCount--;
  } else if (char === '[') {
    bracketCount++;
  } else if (char === ']') {
    bracketCount--;
  }
}

console.log('Final counts:');
console.log('Braces: ' + braceCount);
console.log('Parentheses: ' + parenCount);
console.log('Brackets: ' + bracketCount);

if (braceCount === 0 && parenCount === 0 && bracketCount === 0) {
  console.log('✓ All brackets are properly matched!');
} else {
  console.log('✗ Unmatched brackets detected!');
  if (braceCount !== 0) console.log(`  ${Math.abs(braceCount)} unmatched braces`);
  if (parenCount !== 0) console.log(`  ${Math.abs(parenCount)} unmatched parentheses`);
  if (bracketCount !== 0) console.log(`  ${Math.abs(bracketCount)} unmatched brackets`);
}