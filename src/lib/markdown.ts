import { Note } from '../types/note';

/**
 * Calculates word count, character count, and estimated reading time.
 */
export function getNoteStats(content: string) {
  const text = content.trim();
  const charCount = text.length;
  if (!text) {
    return { wordCount: 0, charCount: 0, readingTimeMin: 0 };
  }
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  // Avg reading speed: 200 words per min
  const readingTimeMin = Math.max(1, Math.ceil(wordCount / 200));
  return { wordCount, charCount, readingTimeMin };
}

/**
 * Extracts the first heading or first meaningful line from markdown content.
 * Handles `# Heading`, `## Heading`, etc.
 */
export function extractTitleFromContent(content: string): string | null {
  if (!content || !content.trim()) return null;
  const lines = content.split('\n');
  
  // First priority: Look for markdown header line: # Heading, ## Heading, etc.
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const headingMatch = line.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch && headingMatch[1]) {
      const clean = headingMatch[1]
        .replace(/[*_~`#\[\]\(\)>]+/g, '')
        .trim();
      if (clean) return clean;
    }
  }

  // Second priority: If no markdown heading, check the very first non-empty line
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const clean = line
      .replace(/[*_~`#\[\]\(\)>]+/g, '')
      .trim();
    if (clean.length > 0 && clean.length <= 60) {
      return clean;
    }
  }

  return null;
}

/**
 * Extracts hashtags (#tag) from content or returns combined unique tags.
 */
export function extractTagsFromContent(content: string, existingTags: string[] = []): string[] {
  const tagRegex = /(?:^|\s)#([a-zA-Z0-9_\-]+)/g;
  const matches: string[] = [];
  let match;
  while ((match = tagRegex.exec(content)) !== null) {
    const tag = match[1].toLowerCase();
    // Exclude header syntax `# Heading` by ensuring tag length > 0 and not just numbers
    if (tag.length >= 2 && isNaN(Number(tag))) {
      matches.push(tag);
    }
  }
  const combined = Array.from(new Set([...existingTags, ...matches]));
  return combined;
}

/**
 * Generates a snippet preview from note markdown content.
 */
export function getNoteSnippet(content: string, maxLength: number = 90): string {
  if (!content) return 'Empty note...';
  // Strip common markdown syntax for clean text snippet
  const clean = content
    .replace(/^#+\s+/gm, '') // headings
    .replace(/[*_~`#\[\]\(\)>]+/g, '') // formatting
    .replace(/!-?\d+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength) + '...';
}

/**
 * Formats relative timestamp for note cards.
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diffSec = Math.floor((now - timestamp) / 1000);

  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;

  const diffHours = Math.floor(diffSec / 3600);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Default initial seed notes for fresh installation.
 */
export function getSeedNotes(): Note[] {
  const now = Date.now();
  return [
    {
      id: 'welcome-note',
      title: 'Welcome to Notes',
      content: `# Welcome to Notes ◒

Notes is a minimal, fast, distraction-free Markdown editor designed for seamless writing and deep focus.

## Key Features

- **Split Editor & Live Preview**: Real-time side-by-side editing with synchronized scrolling.
- **Keyboard Shortcuts**: Power-user friendly with full command palette support (\`Cmd+P\` or \`Ctrl+P\`).
- **Local Persistence**: All notes are stored securely in your browser's IndexedDB.
- **Tags & Search**: Organize notes with inline hashtags like #welcome #guide #notes.
- **Import & Export**: Backup or export as Markdown (\`.md\`), HTML, or ZIP bundles.

## Markdown Syntax Cheat Sheet

### Typography & Lists
* *Italics* and **Bold text**
* ~~Strikethrough~~ text and \`inline code\`
* Blockquotes for quotes or callouts:
> "Simplicity is about subtracting the obvious and adding the meaningful." — John Maeda

### Checklists & Tasks
- [x] Create a minimal note
- [x] Test split view mode
- [ ] Add your first custom #ideas note

### Code Snippets
\`\`\`typescript
function greetUser(name: string): string {
  return \`Hello, \${name}! Welcome to Notes.\`;
}
console.log(greetUser("Writer"));
\`\`\`

Press \`Cmd+N\` to create a new note!`,
      createdAt: now - 1000 * 60 * 30, // 30 mins ago
      updatedAt: now - 1000 * 60 * 5,
      pinned: true,
      deleted: false,
      tags: ['welcome', 'guide', 'notes'],
    },
    {
      id: 'docker-cheatsheet',
      title: 'Docker Commands & Architecture',
      content: `# Docker Commands & Cheat Sheet

Quick reference guide for common Docker operations and architecture concepts. #docker #devops #cheatsheet

## Essential Commands

\`\`\`bash
# Build an image from Dockerfile
docker build -t my-app:latest .

# Run container on port 3000
docker run -d -p 3000:3000 --name running-app my-app:latest

# View active logs
docker logs -f running-app

# Inspect active processes
docker ps -a
\`\`\`

## Container vs Image

| Property | Docker Image | Docker Container |
| :--- | :--- | :--- |
| **State** | Read-only template | Executable instance |
| **Storage** | Layered filesystem | Writable container layer |
| **Lifecycle** | Immutable artifact | Volatile runtime |

## Best Practices

1. Use multi-stage builds to shrink final container size.
2. Never run applications as root user inside the container.
3. Leverage \`.dockerignore\` to skip \`node_modules\` and secrets.`,
      createdAt: now - 1000 * 3600 * 5, // 5 hours ago
      updatedAt: now - 1000 * 3600 * 2,
      pinned: true,
      deleted: false,
      tags: ['docker', 'devops', 'cheatsheet'],
    },
    {
      id: 'product-strategy',
      title: 'Product Strategy & Architecture Ideas',
      content: `# Product Strategy & Architecture #ideas #strategy

Brainstorming notes for the next product iteration focusing on performance, minimalism, and developer experience.

## Objectives

- **Sub-10ms Input Latency**: Ensure editing feels native with debounced state sync.
- **Offline-First Resilience**: Zero dependency on external backend APIs for core note writing.
- **Keyboard Navigation**: 100% feature parity with keyboard shortcuts.

## Next Steps
- [x] Define minimalist monochrome visual identity
- [x] Build IndexedDB storage layer
- [ ] Add PDF export feature
- [ ] Support custom font family choices in settings`,
      createdAt: now - 1000 * 3600 * 28, // Yesterday
      updatedAt: now - 1000 * 3600 * 12,
      pinned: false,
      deleted: false,
      tags: ['ideas', 'strategy'],
    },
  ];
}
