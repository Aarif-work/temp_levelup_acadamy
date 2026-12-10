import { ExternalLink } from "lucide-react";

/**
 * Parses text containing raw URLs (https://...), Markdown links ([text](url)),
 * bullet points (- , • , *), or numbered lists (1. , 1- , 1) ) and renders them
 * into structured JSX elements with clickable, secure blue links.
 */
export const renderFormattedContent = (text, className = "text-xs text-slate-700 font-medium") => {
  if (!text || typeof text !== "string") return null;

  const parseLinksAndText = (str) => {
    // Regex matches markdown links [title](url) OR raw URLs (http://, https://, www.)
    const regex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|((?:https?:\/\/|www\.)[^\s]+)/gi;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIndex) {
        parts.push(str.substring(lastIndex, match.index));
      }

      if (match[1] && match[2]) {
        // Markdown link [title](url)
        const title = match[1];
        const url = match[2];
        parts.push(
          <a
            key={match.index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 font-extrabold underline underline-offset-2 break-all inline-flex items-center gap-1 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            {title}
            <ExternalLink className="w-3 h-3 inline-block shrink-0 opacity-80" />
          </a>
        );
      } else if (match[3]) {
        // Raw URL
        let rawUrl = match[3];
        let href = rawUrl.startsWith("www.") ? `https://${rawUrl}` : rawUrl;
        
        // Strip trailing punctuation like '.', ',', ';', '!' if pasted at end of sentence
        let cleanDisplay = rawUrl;
        if (/[.,;!]$/.test(cleanDisplay)) {
          cleanDisplay = cleanDisplay.slice(0, -1);
          if (/[.,;!]$/.test(href)) {
            href = href.slice(0, -1);
          }
        }

        parts.push(
          <a
            key={match.index}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 font-extrabold underline underline-offset-2 break-all inline-flex items-center gap-1 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            {cleanDisplay}
            <ExternalLink className="w-3 h-3 inline-block shrink-0 opacity-80" />
          </a>
        );
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < str.length) {
      parts.push(str.substring(lastIndex));
    }

    return parts.length > 0 ? parts : str;
  };

  // Separate inline list items like "1- ... 2- ..." or "1. ... 2. ..." onto new lines
  const normalizedText = text
    .replace(/(\s)(\d+[-.]\s)/g, "\n$2")
    .trim();

  const lines = normalizedText.split("\n");

  return (
    <div className={`space-y-2 text-left ${className}`}>
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={lineIdx} className="h-1" />;

        // Match list patterns: "1-", "1.", "1)", "-", "•", "*"
        const listMatch = trimmed.match(/^(\d+[-.)]|[-•*])\s*(.*)$/);

        if (listMatch) {
          const bullet = listMatch[1];
          const content = listMatch[2];
          return (
            <div key={lineIdx} className="flex items-start gap-2 text-left">
              <span className="font-extrabold text-blue-600 shrink-0 select-none bg-blue-50 px-1.5 py-0.5 rounded text-[10.5px] border border-blue-100/80 leading-none mt-0.5">
                {bullet}
              </span>
              <div className="flex-1 min-w-0 leading-relaxed">
                {parseLinksAndText(content)}
              </div>
            </div>
          );
        }

        return (
          <div key={lineIdx} className="leading-relaxed">
            {parseLinksAndText(trimmed)}
          </div>
        );
      })}
    </div>
  );
};
