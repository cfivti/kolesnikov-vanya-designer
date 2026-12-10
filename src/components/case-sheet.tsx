'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import SmoothSurface from './smooth-surface';
import FlightCase from './flight-case';
import ListokCase from './listok-case';
import type { Project } from './project-feed';

// Mobile Safari can scroll past a locked body when a touch reaches a scroll boundary.
function containTouchScroll(dialog: HTMLDialogElement, scroller: HTMLDivElement) {
  let previousY = 0;

  function onTouchStart(event: TouchEvent) {
    previousY = event.touches[0].clientY;
  }

  function onTouchMove(event: TouchEvent) {
    if (event.touches.length !== 1) return;
    const touchY = event.touches[0].clientY;
    const movement = touchY - previousY;
    previousY = touchY;

    if (!event.cancelable || movement === 0) return;
    const outsideScroller = !scroller.contains(event.target as Node);
    const beyondTop = movement > 0 && scroller.scrollTop <= 0;
    const beyondBottom = movement < 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;

    if (outsideScroller || beyondTop || beyondBottom) event.preventDefault();
  }

  dialog.addEventListener('touchstart', onTouchStart, { passive: true });
  dialog.addEventListener('touchmove', onTouchMove, { passive: false });
  return () => {
    dialog.removeEventListener('touchstart', onTouchStart);
    dialog.removeEventListener('touchmove', onTouchMove);
  };
}

export default function CaseSheet({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const open = project !== null;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [closing, setClosing] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollRef.current;
    if (!open || !dialog || !scroller) return;

    const previousFocus = document.activeElement;
    const { scrollX, scrollY } = window;
    setClosing(false);

    // Do not let initial focus scroll the document on open.
    dialog.autofocus = true;
    dialog.showModal();
    scroller.scrollTop = 0;
    if (window.scrollX !== scrollX || window.scrollY !== scrollY) window.scrollTo(scrollX, scrollY);

    const restoreTouchScroll = containTouchScroll(dialog, scroller);
    return () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
      closeTimer.current = null;
      restoreTouchScroll();
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  function finishClose() {
    if (closeTimer.current === null) return;
    clearTimeout(closeTimer.current);
    closeTimer.current = null;
    onClose();
  }

  function requestClose() {
    if (!open || closeTimer.current !== null) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }
    setClosing(true);
    // Fall back if a viewport change interrupts the animation.
    closeTimer.current = setTimeout(finishClose, 380);
  }

  return (
    <dialog
      ref={dialogRef}
      className={`case-sheet-shell${project ? ` is-${project.id}-case` : ''}${closing ? ' is-closing' : ''}`}
      aria-label={project ? `Кейс: ${project.title}` : 'Кейс проекта'}
      onCancel={event => {
        event.preventDefault();
        requestClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="case-sheet-backdrop" aria-hidden="true" />
      <SmoothSurface
        className="case-sheet"
        cornerRadius={32}
        squareBottom
        onAnimationEnd={event => {
          if (event.target === event.currentTarget && event.animationName.startsWith('case-sheet-leave')) finishClose();
        }}
      >
        <button type="button" className="case-sheet-close" aria-label="Закрыть кейс" onClick={requestClose}>
          <X aria-hidden="true" />
        </button>
        <div ref={scrollRef} className="case-sheet-scroll" tabIndex={0} role="region" aria-label="Содержание кейса">
          {project?.id === 'flight' && <FlightCase />}
          {project?.id === 'listok' && <ListokCase />}
        </div>
      </SmoothSurface>
    </dialog>
  );
}
