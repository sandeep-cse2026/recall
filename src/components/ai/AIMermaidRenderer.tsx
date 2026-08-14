import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Copy, Check, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface AIMermaidRendererProps {
  chart: string;
  isDark?: boolean;
}

export const AIMermaidRenderer: React.FC<AIMermaidRendererProps> = ({ chart, isDark = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'neutral',
      securityLevel: 'loose',
      fontFamily: 'inherit',
    });

    const renderChart = async () => {
      if (!chart.trim()) return;
      try {
        setError(null);
        const uniqueId = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
        const { svg } = await mermaid.render(uniqueId, chart);
        setSvgContent(svg);
      } catch (err: any) {
        console.error('Mermaid render error:', err);
        setError('Invalid Mermaid diagram syntax');
      }
    };

    renderChart();
  }, [chart, isDark]);

  const handleCopy = () => {
    navigator.clipboard.writeText(chart);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (error) {
    return (
      <div className="my-4 p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 text-xs font-mono">
        <p className="font-semibold mb-1">Diagram Render Error</p>
        <pre className="whitespace-pre-wrap">{chart}</pre>
      </div>
    );
  }

  return (
    <div className="my-6 rounded-2xl border border-[#e5e5e5] dark:border-[#27272a] bg-white dark:bg-[#18181b] shadow-xs overflow-hidden">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#f8f8f8] dark:bg-[#202023] border-b border-[#e5e5e5] dark:border-[#27272a] text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#737373] dark:text-[#a1a1aa] uppercase">
            Mermaid Diagram
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Zoom controls */}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
            className="p-1.5 rounded-lg text-[#737373] dark:text-[#a1a1aa] hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-[#737373] dark:text-[#a1a1aa] w-8 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.0, z + 0.15))}
            className="p-1.5 rounded-lg text-[#737373] dark:text-[#a1a1aa] hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 rounded-lg text-[#737373] dark:text-[#a1a1aa] hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1" />

          {/* Copy Source */}
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[28px] px-2.5 py-1 rounded-md bg-white dark:bg-[#27272a] hover:bg-zinc-100 dark:hover:bg-[#3f3f46] text-[#1c1917] dark:text-[#fafaf9] transition-all text-[11px] flex items-center gap-1.5 font-sans cursor-pointer shadow-2xs border border-[#e5e5e5] dark:border-[#3f3f46]"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#737373] dark:text-[#a1a1aa]" />
                <span className="font-medium">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* SVG Canvas Area */}
      <div
        ref={containerRef}
        className="p-6 overflow-x-auto flex items-center justify-center bg-white dark:bg-[#18181b] min-h-[160px]"
      >
        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.15s ease-out' }}
          dangerouslySetInnerHTML={{ __html: svgContent }}
          className="flex items-center justify-center"
        />
      </div>
    </div>
  );
};
