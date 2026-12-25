import React, { useMemo } from 'react';
import katex from 'katex';
import { tokenizePhysicsText } from '../utils/physicsTypography';

interface FormulaViewProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Renders LaTeX physics formulas with crisp textbook KaTeX typography
 * (real fractions, square roots, vectors, Greek symbols, summations, integrals).
 */
export const FormulaView: React.FC<FormulaViewProps> = ({
  latex,
  displayMode = false,
  className = '',
}) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return '';
    }
  }, [latex, displayMode]);

  if (!html) {
    return <span className={`font-mono ${className}`}>{latex}</span>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

interface PhysicsTextProps {
  text: string;
  className?: string;
}

/**
 * Renders prose/label text with cleanly formatted physics subscripts & Unicode symbols.
 */
export const PhysicsText: React.FC<PhysicsTextProps> = ({ text, className }) => {
  const tokens = useMemo(() => tokenizePhysicsText(text), [text]);

  return (
    <span className={className}>
      {tokens.map((tok, i) =>
        tok.type === 'sub' ? (
          <sub key={i} className="text-[0.78em] leading-none font-semibold">
            {tok.value}
          </sub>
        ) : tok.type === 'sup' ? (
          <sup key={i} className="text-[0.78em] leading-none font-semibold">
            {tok.value}
          </sup>
        ) : (
          <React.Fragment key={i}>{tok.value}</React.Fragment>
        )
      )}
    </span>
  );
};
