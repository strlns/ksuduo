import {createPortal} from 'react-dom';
import {useCallback, useEffect, useRef, useState} from 'react';

/** Touch-only guard; keyboard activation uses the regular confirmation flow. */
export function NextHintButton({guarded, disabled, onHint, onHold}: {
  guarded: boolean; disabled: boolean; onHint: () => void; onHold: () => void;
}) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [help, setHelp] = useState(false);
  const control = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const target = control.current;
    if (!target) return;
    // Cancel Safari's text gestures before the tap can select text or open a callout.
    // Pointer events deliver both short taps and holds without a synthetic click.
    const preventCallout = (event: TouchEvent) => {
      if (event.cancelable && event.touches.length === 1) event.preventDefault();
    };
    target.addEventListener('touchstart', preventCallout, {passive: false});
    return () => target.removeEventListener('touchstart', preventCallout);
  }, []);
  const pointer = useRef<{id: number; x: number; y: number} | null>(null);
  const suppressPointerClick = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const cancel = useCallback(() => {
    pointer.current = null;
    clearInterval(timer.current);
    timer.current = undefined;
    setRemaining(null);
  }, []);
  useEffect(() => {
    cancel();
    setHelp(false);
  }, [disabled, guarded, cancel]);
  useEffect(() => {
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancel);
    return () => {
      clearInterval(timer.current);
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', cancel);
    };
  }, [cancel]);
  return <span ref={control} className="next-hint-control"
    onContextMenu={event => event.preventDefault()}>
    <button type="button" data-aquatic-cue className={`next-hint-button${remaining !== null ? ' holding' : ''}`}
      disabled={disabled} aria-label={guarded ? 'Next Hint (hold for 2 seconds)' : 'Next Hint'}
      onPointerDown={event => {
        if (event.isPrimary === false || pointer.current) return;
        suppressPointerClick.current = event.pointerType !== 'mouse';
        if (!suppressPointerClick.current || disabled) return;
        pointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setHelp(false);
        if (!guarded) return;
        setRemaining(2);
        const started = Date.now();
        timer.current = setInterval(() => {
          const left = Math.max(0, Math.ceil((2000 - (Date.now() - started)) / 1000));
          if (left === 0) {
            cancel();
            onHold();
          } else setRemaining(left);
        }, 50);
      }}
      onPointerUp={event => {
        if (!pointer.current || pointer.current.id !== event.pointerId) return;
        cancel();
        if (guarded) setHelp(true);
        else onHint();
      }}
      onPointerCancel={event => {if (pointer.current?.id === event.pointerId) cancel();}}
      onLostPointerCapture={event => {if (pointer.current?.id === event.pointerId) cancel();}}
      onPointerMove={event => {
        const start = pointer.current;
        if (!start || start.id !== event.pointerId) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
        if (outside || (!guarded && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10)) cancel();
      }}
      onClick={event => {
        if (event.detail === 0 || !suppressPointerClick.current) onHint();
      }}>Next Hint</button>
    {remaining !== null && createPortal(
      <small className="hold-countdown" role="status">Keep holding · {remaining}s</small>, document.body)}
    <small className="next-hint-feedback" role={help ? "status" : undefined}>{help ? 'Hold for 2 seconds' : ''}</small>
  </span>;
}
