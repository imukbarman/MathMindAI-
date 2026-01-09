import React, { useMemo } from 'react';
import katex from 'katex';

interface MathRendererProps {
  expression: string;
  block?: boolean;
  className?: string;
}

const MathRenderer: React.FC<MathRendererProps> = ({ expression, block = false, className = '' }) => {
  const html = useMemo(() => {
    try {
      // katex.render throws an error if document.compatMode === 'BackCompat' (quirks mode).
      // katex.renderToString does not perform this check, allowing us to render 
      // even if the environment is detected as quirks mode.
      return katex.renderToString(expression, {
        throwOnError: false,
        displayMode: block,
        output: 'html',
      });
    } catch (error) {
      console.error("KaTeX rendering error:", error);
      return null;
    }
  }, [expression, block]);

  if (html === null) {
    return <span className={className}>{expression}</span>;
  }

  return (
    <span 
      className={className}
      dangerouslySetInnerHTML={{ __html: html }} 
    />
  );
};

export default MathRenderer;