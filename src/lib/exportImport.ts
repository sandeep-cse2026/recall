import JSZip from 'jszip';
import { Note } from '../types/note';

/**
 * Downloads a file to user's computer.
 */
function downloadBlob(content: BlobPart, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Clean filename slug.
 */
function slugifyTitle(title: string): string {
  const clean = title.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim();
  return clean ? clean.replace(/\s+/g, '-').toLowerCase() : 'untitled-note';
}

/**
 * Export single note as Markdown (.md).
 */
export function exportNoteAsMarkdown(note: Note) {
  const filename = `${slugifyTitle(note.title)}.md`;
  downloadBlob(note.content, filename, 'text/markdown;charset=utf-8');
}

/**
 * Export single note as standalone HTML document.
 */
export function exportNoteAsHTML(note: Note, renderedHtml: string) {
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${note.title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
      line-height: 1.6;
      color: #1a1a1a;
      background-color: #fcfcfd;
    }
    h1, h2, h3 { line-height: 1.2; }
    code { background: #f4f4f5; padding: 2px 6px; border-radius: 4px; font-family: monospace; }
    pre { background: #18181b; color: #f4f4f5; padding: 16px; border-radius: 8px; overflow-x: auto; }
    pre code { background: none; color: inherit; padding: 0; }
    blockquote { border-left: 3px solid #d4d4d8; margin: 0; padding-left: 16px; color: #71717a; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #e4e4e7; padding: 8px 12px; text-align: left; }
    th { background: #f4f4f5; }
  </style>
</head>
<body>
  <h1>${note.title}</h1>
  ${renderedHtml}
</body>
</html>`;

  const filename = `${slugifyTitle(note.title)}.html`;
  downloadBlob(fullHtml, filename, 'text/html;charset=utf-8');
}

/**
 * Export all notes as a ZIP file.
 */
export async function exportAllNotesAsZIP(notes: Note[]): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder('notes-export');

  const activeNotes = notes.filter((n) => !n.deleted);
  const usedFilenames = new Set<string>();

  activeNotes.forEach((note) => {
    let baseName = slugifyTitle(note.title);
    let filename = `${baseName}.md`;
    let counter = 1;
    while (usedFilenames.has(filename)) {
      filename = `${baseName}-${counter}.md`;
      counter++;
    }
    usedFilenames.add(filename);
    folder?.file(filename, note.content);
  });

  const zipContent = await zip.generateAsync({ type: 'blob' });
  downloadBlob(zipContent, `notes-backup-${new Date().toISOString().slice(0, 10)}.zip`, 'application/zip');
}

/**
 * Import files (.md, .markdown, .txt) into note objects.
 */
export async function importMarkdownFiles(files: FileList | File[]): Promise<Partial<Note>[]> {
  const importedNotes: Partial<Note>[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (
      !file.name.endsWith('.md') &&
      !file.name.endsWith('.markdown') &&
      !file.name.endsWith('.txt')
    ) {
      continue;
    }

    const content = await file.text();
    // Try to derive title from first # header or filename
    let title = file.name.replace(/\.(md|markdown|txt)$/i, '');
    const headerMatch = content.match(/^#\s+(.+)$/m);
    if (headerMatch && headerMatch[1]) {
      title = headerMatch[1].trim();
    }

    importedNotes.push({
      title: title || 'Untitled Note',
      content,
    });
  }

  return importedNotes;
}
