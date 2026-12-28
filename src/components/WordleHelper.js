import React, { useState, useEffect, useCallback, useMemo } from 'react';
import '../styles/WordleHelper.css';
import LetterSlot from './LetterSlot';
import MarkingRadio from './MarkingRadio';
import Keyboard from './Keyboard';
import ResultsPanel from './ResultsPanel';
import { getPermutations } from '../utils/permutations';
import wordleWords from '../data/wordle1.json';

const SLOT_COUNT = 5;
const MAX_PERMUTATIONS_SHOWN = 1000;
const emptyYellows = () => Array.from({ length: SLOT_COUNT }, () => []);

const WordleHelper = () => {
  const [slots, setSlots] = useState(Array(SLOT_COUNT).fill(''));
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [selectedColor, setSelectedColor] = useState(null);
  const [keyMarks, setKeyMarks] = useState({});
  const [showPermutations, setShowPermutations] = useState(false);
  const [validOnly, setValidOnly] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  // Per slot: letters that are in the word but NOT in that slot (a yellow
  // tile in that column). Edited by holding a slot, then tapping keys.
  const [slotYellows, setSlotYellows] = useState(emptyYellows);
  const [editingSlot, setEditingSlot] = useState(null);

  const toggleSlotYellow = useCallback((letter) => {
    const key = letter.toLowerCase();
    setSlotYellows(prev => prev.map((list, i) => {
      if (i !== editingSlot) return list;
      return list.includes(key) ? list.filter(l => l !== key) : [...list, key];
    }));
  }, [editingSlot]);

  const handleLetterInput = useCallback((letter) => {
    setSlots(prev => {
      const next = [...prev];
      next[selectedSlot] = letter.toUpperCase();
      return next;
    });
  }, [selectedSlot]);

  const handleKeyMark = useCallback((letter) => {
    const key = letter.toLowerCase();
    setKeyMarks(prev => {
      if (prev[key] === selectedColor) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: selectedColor };
    });
  }, [selectedColor]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (editingSlot !== null && (e.key === 'Escape' || e.key === 'Enter')) {
        setEditingSlot(null);
        return;
      }
      const letter = e.key.toUpperCase();
      if (!/^[A-Z]$/.test(letter)) return;
      if (editingSlot !== null) {
        toggleSlotYellow(letter);
      } else if (selectedColor !== null) {
        handleKeyMark(letter);
      } else {
        handleLetterInput(letter);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedColor, editingSlot, handleKeyMark, handleLetterInput, toggleSlotYellow]);

  const handleSlotClick = (index) => {
    // While editing yellow letters, a tap on any slot just finishes editing
    if (editingSlot !== null) {
      setEditingSlot(null);
      return;
    }
    if (slots[index]) {
      setSlots(prev => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
    }
    setSelectedSlot(index);
  };

  const handleSlotHold = (index) => {
    setEditingSlot(prev => (prev === index ? null : index));
  };

  const handleColorChange = (color) => {
    setEditingSlot(null);
    setSelectedColor(prev => (prev === color ? null : color));
  };

  const handleReset = () => {
    setSlots(Array(SLOT_COUNT).fill(''));
    setKeyMarks({});
    setSlotYellows(emptyYellows());
    setEditingSlot(null);
    setSelectedSlot(0);
    setSelectedColor(null);
    setShowPermutations(false);
    setValidOnly(false);
    setListOpen(false);
  };

  const handleKeyClick = (letter) => {
    if (editingSlot !== null) {
      toggleSlotYellow(letter);
    } else if (selectedColor !== null) {
      handleKeyMark(letter);
    } else {
      handleLetterInput(letter);
    }
  };

  const isValidWord = useMemo(() => {
    if (slots.some(l => !l)) return false;
    return wordleWords.includes(slots.join('').toLowerCase());
  }, [slots]);

  const matchingWords = useMemo(() => {
    if (!showPermutations || !validOnly) return [];

    return wordleWords.filter(word => {
      const w = word.toLowerCase();

      // 1. Slot letters fix exact positions
      for (let i = 0; i < SLOT_COUNT; i++) {
        const letter = slots[i]?.toLowerCase();
        if (letter && w[i] !== letter) return false;
      }

      // 2. Keyboard marks: yellow/green = must contain, dark = must not contain
      for (const [letter, color] of Object.entries(keyMarks)) {
        if (color === 'dark' && w.includes(letter)) return false;
        if ((color === 'yellow' || color === 'green') && !w.includes(letter)) return false;
      }

      // 3. Slot yellows: the letter is in the word, but not in that slot
      for (let i = 0; i < SLOT_COUNT; i++) {
        for (const letter of slotYellows[i]) {
          if (w[i] === letter || !w.includes(letter)) return false;
        }
      }

      return true;
    });
  }, [slots, keyMarks, slotYellows, showPermutations, validOnly]);

  // What the list below the keyboard holds: `total` may be larger than `sample`
  const results = useMemo(() => {
    if (!showPermutations) return { total: 0, sample: [] };
    if (validOnly) return { total: matchingWords.length, sample: matchingWords };
    return getPermutations(slots, keyMarks, slotYellows, MAX_PERMUTATIONS_SHOWN);
  }, [showPermutations, validOnly, matchingWords, slots, keyMarks, slotYellows]);

  // Letters known to be in the word, for colouring the list
  const requiredLetters = useMemo(() => new Set([
    ...Object.keys(keyMarks).filter(l => keyMarks[l] !== 'dark'),
    ...slotYellows.flat(),
  ]), [keyMarks, slotYellows]);

  const handleShowPermutations = (checked) => {
    setShowPermutations(checked);
    setListOpen(false);   // always start with just the count
  };

  // What the keyboard shows. While a slot's yellows are being edited, only
  // that slot's letters are lit so it is clear what a tap will add or remove;
  // otherwise slot yellows show as yellow unless the key has its own mark.
  const keyColors = useMemo(() => {
    const colors = {};
    const lists = editingSlot !== null ? [slotYellows[editingSlot]] : slotYellows;
    lists.forEach(list => list.forEach(l => { colors[l] = 'yellow'; }));
    return editingSlot !== null ? colors : { ...colors, ...keyMarks };
  }, [slotYellows, editingSlot, keyMarks]);

  return (
    <div className="wordle-helper">
      <header className="app-header">
        <h1>WORDLE HELPER</h1>
      </header>

      <div className={`slots-row${isValidWord ? ' valid-word' : ''}`}>
        {slots.map((letter, index) => (
          <LetterSlot
            key={index}
            letter={letter}
            isSelected={selectedSlot === index && selectedColor === null && editingSlot === null}
            isEditing={editingSlot === index}
            yellows={slotYellows[index]}
            onClick={() => handleSlotClick(index)}
            onHold={() => handleSlotHold(index)}
          />
        ))}
      </div>

      <div className="yellow-edit-bar">
        {editingSlot !== null && (
          <>
            <span>Yellow letters for slot {editingSlot + 1}: tap keys to add or remove</span>
            <button className="yellow-edit-done" onClick={() => setEditingSlot(null)}>Done</button>
          </>
        )}
      </div>

      <div className="marking-controls">
        <div className="marking-radios">
          <MarkingRadio color="dark"   selected={selectedColor === 'dark'}   onChange={() => handleColorChange('dark')} />
          <MarkingRadio color="yellow" selected={selectedColor === 'yellow'} onChange={() => handleColorChange('yellow')} />
          <MarkingRadio color="green"  selected={selectedColor === 'green'}  onChange={() => handleColorChange('green')} />
          <button className="reset-button" onClick={handleReset}>Reset</button>
        </div>
      </div>

      <Keyboard onLetterClick={handleKeyClick} keyColors={keyColors} />

      <ResultsPanel
        results={results}
        slots={slots}
        requiredLetters={requiredLetters}
        showPermutations={showPermutations}
        onShowPermutations={handleShowPermutations}
        validOnly={validOnly}
        onValidOnly={setValidOnly}
        listOpen={listOpen}
        onToggleList={() => setListOpen(o => !o)}
      />
    </div>
  );
};

export default WordleHelper;
