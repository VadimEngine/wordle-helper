import React, { memo } from 'react';
import '../styles/ResultsPanel.css';

const Option = ({ label, checked, disabled, onChange }) => (
  <label className={`results-option${disabled ? ' disabled' : ''}`}>
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span>{label}</span>
  </label>
);

// Known letters are coloured like Wordle tiles: green when the slot is fixed,
// yellow when the letter must be somewhere in the word.
const WordList = memo(({ words, slots, requiredLetters }) => {
  const colorOf = (letter, i) => {
    if (slots[i]) return 'green';
    return requiredLetters.has(letter) ? 'yellow' : null;
  };
  return (
    <ul className="results-list">
      {words.map(word => (
        <li key={word}>
          {word.split('').map((letter, i) => {
            const color = colorOf(letter, i);
            return color
              ? <span key={i} className={`letter-${color}`}>{letter}</span>
              : letter;
          })}
        </li>
      ))}
    </ul>
  );
});

// Everything below the keyboard: the options, the count and the list.
// `results.total` may be larger than the number of words in `results.sample`.
const ResultsPanel = ({
  results, slots, requiredLetters,
  showPermutations, onShowPermutations,
  validOnly, onValidOnly,
  listOpen, onToggleList,
}) => {
  const { total, sample } = results;
  const noun = (validOnly ? 'valid word' : 'permutation') + (total === 1 ? '' : 's');
  const isPartial = total > sample.length;

  return (
    <section className="results-panel">
      <div className="results-options">
        <Option label="Show permutations" checked={showPermutations} onChange={onShowPermutations} />
        <Option label="Valid words only" checked={validOnly} disabled={!showPermutations} onChange={onValidOnly} />
      </div>

      {showPermutations && (
        <button className="results-summary" onClick={onToggleList} aria-expanded={listOpen}>
          <span className="results-heading">
            <span className="results-count">{total.toLocaleString()}</span>
            <span className="results-noun">{noun}</span>
          </span>
          <span className="results-toggle">{listOpen ? 'Hide' : 'View'} list {listOpen ? '▲' : '▼'}</span>
        </button>
      )}

      {showPermutations && listOpen && (
        total === 0
          ? <p className="results-note">Nothing fits these letters</p>
          : (
            <>
              <WordList words={sample} slots={slots} requiredLetters={requiredLetters} />
              {isPartial && (
                <p className="results-note">Too many to list, showing {sample.length.toLocaleString()} examples</p>
              )}
            </>
          )
      )}
    </section>
  );
};

export default ResultsPanel;
