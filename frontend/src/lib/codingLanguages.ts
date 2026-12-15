export const ALL_CODING_LANGUAGES = [
  'python',
  'javascript',
  'typescript',
  'c',
  'cpp',
  'java',
  'csharp',
  'go',
  'rust',
  'ruby',
  'php',
  'kotlin',
  'swift',
  'scala',
  'bash',
  'r',
] as const;

export const LANGUAGE_LABELS: Record<string, string> = {
  python: 'Python 3',
  javascript: 'JavaScript (Node.js)',
  typescript: 'TypeScript',
  c: 'C (GCC)',
  cpp: 'C++ (G++)',
  java: 'Java (OpenJDK)',
  csharp: 'C#',
  go: 'Go',
  rust: 'Rust',
  ruby: 'Ruby',
  php: 'PHP',
  kotlin: 'Kotlin',
  swift: 'Swift',
  scala: 'Scala',
  bash: 'Bash',
  r: 'R',
  sql: 'SQL (Sandbox)',
};

export const MONACO_LANG_MAP: Record<string, string> = {
  python: 'python',
  javascript: 'javascript',
  typescript: 'typescript',
  c: 'c',
  cpp: 'cpp',
  java: 'java',
  csharp: 'csharp',
  go: 'go',
  rust: 'rust',
  ruby: 'ruby',
  php: 'php',
  kotlin: 'kotlin',
  swift: 'swift',
  scala: 'scala',
  bash: 'shell',
  r: 'r',
  sql: 'sql',
};

export function getStarterTemplate(lang: string, problemTitle: string, existingStarter?: Record<string, string>): string {
  if (existingStarter && existingStarter[lang]) {
    return existingStarter[lang];
  }
  switch (lang) {
    case 'python':
      return `# ${problemTitle}\ndef solve():\n    # Read from input() and print result\n    pass\n\nif __name__ == "__main__":\n    solve()\n`;
    case 'javascript':
      return `// ${problemTitle}\nconst fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\nfunction solve(raw) {\n  // Write your logic here\n}\n\nsolve(input);\n`;
    case 'typescript':
      return `// ${problemTitle}\nimport * as fs from 'fs';\nconst input: string = fs.readFileSync(0, 'utf8').trim();\n\nfunction solve(raw: string): void {\n  // Write your logic here\n}\n\nsolve(input);\n`;
    case 'c':
      return `// ${problemTitle}\n#include <stdio.h>\n\nint main(void) {\n    // Read from stdin and print result\n    return 0;\n}\n`;
    case 'cpp':
      return `// ${problemTitle}\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // Write your solution here\n    return 0;\n}\n`;
    case 'java':
      return `// ${problemTitle}\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}\n`;
    case 'csharp':
      return `// ${problemTitle}\nusing System;\n\npublic class Program {\n    public static void Main() {\n        // Write your solution here\n    }\n}\n`;
    case 'go':
      return `// ${problemTitle}\npackage main\n\nimport (\n\t"fmt"\n)\n\nfunc main() {\n\t_ = fmt.Sprint()\n}\n`;
    case 'rust':
      return `// ${problemTitle}\nuse std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    let _ = io::stdin().read_to_string(&mut input);\n}\n`;
    case 'ruby':
      return `# ${problemTitle}\ninput = STDIN.read.strip\n# Write your solution here\n`;
    case 'php':
      return `<?php\n// ${problemTitle}\n$input = trim(stream_get_contents(STDIN));\n`;
    case 'kotlin':
      return `// ${problemTitle}\nimport java.util.Scanner\n\nfun main() {\n    val sc = Scanner(System.\`in\`)\n    // Write your solution here\n}\n`;
    case 'swift':
      return `// ${problemTitle}\nimport Foundation\n\n// Write your solution here\n`;
    case 'scala':
      return `// ${problemTitle}\nobject Main extends App {\n  // Write your solution here\n}\n`;
    case 'bash':
      return `#!/usr/bin/env bash\n# ${problemTitle}\nread -r line\n`;
    case 'r':
      return `# ${problemTitle}\ninput <- readLines("stdin", warn = FALSE)\n`;
    default:
      return `// ${problemTitle}\n`;
  }
}
