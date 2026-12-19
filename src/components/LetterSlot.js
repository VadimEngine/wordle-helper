import React, { useRef } from 'react';
import '../styles/LetterSlot.css';

const HOLD_MS = 450;        // how long a press must last to count as a hold
const MOVE_TOLERANCE = 10;  // px the finger may drift before the hold is cancelled

// A tap calls onClick; pressing and holding calls onHold instead.
// `yellows` are the letters known to be in the word but not in this slot.
const LetterSlot = ({ letter, isSelected, isEditing, yellows = [], onClick, onHold }) => {
  const timerRef = useRef(null);
  const startRef = useRef(null);
  const heldRef = useRef(false);

  const cancelHold = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    heldRef.current = false;
    startRef.current = { x: e.clientX, y: e.clientY };
    cancelHold();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      heldRef.current = true;   // the click that follows the release is ignored
      onHold();
    }, HOLD_MS);
  };

  const handlePointerMove = (e) => {
    if (!timerRef.current || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > MOVE_TOLERANCE) cancelHold();
  };

  const handleClick = () => {
    if (heldRef.current) {
      heldRef.current = false;
      return;
    }
    onClick();
  };

  return (
    <div className="letter-slot-column">
      <div
        className={`letter-slot${isSelected ? ' selected' : ''}${isEditing ? ' editing' : ''}`}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
      >
        {letter}
      </div>
      <div className="slot-yellows">
        {yellows.map((l) => (
          <span key={l} className="slot-yellow-chip">{l}</span>
        ))}
      </div>
    </div>
  );
};

export default LetterSlot;
