import React from 'react';

interface HighlightMatchesProps {
  text: string;
  query: string;
}

const HighlightMatches: React.FC<HighlightMatchesProps> = ({ text, query }) => {
  if (!query) {
    return <>{text}</>;
  }
  if (!text) {
    return null;
  }
  
  const textString = String(text);
  const regex = new RegExp(`(${query.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
  const parts = textString.split(regex);

  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>
      )}
    </>
  );
};

export default HighlightMatches;
