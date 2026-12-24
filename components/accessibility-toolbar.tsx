'use client';

import { Icon } from '@/components/icon';
import { faCircleHalfStroke, faMinus, faPlus, faUniversalAccess } from '@fortawesome/free-solid-svg-icons';
import { useAccessibility } from '@/lib/accessibility-context';
import { useId, useState } from 'react';

export function AccessibilityToolbar() {
  const { increaseFont, decreaseFont, toggleHighContrast, highContrast } = useAccessibility();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="a11y-toolbar">
      <button
        type="button"
        className="a11y-toolbar__fab"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Abrir opções de acessibilidade"
        onClick={() => setOpen((o) => !o)}
      >
        <Icon icon={faUniversalAccess} />
      </button>
      {open ? (
        <div
          id={panelId}
          role="region"
          aria-label="Ferramentas de acessibilidade"
          className="a11y-toolbar__panel"
        >
          <button type="button" className="a11y-toolbar__action" onClick={increaseFont}>
            <Icon icon={faPlus} /> Aumentar fonte
          </button>
          <button type="button" className="a11y-toolbar__action" onClick={decreaseFont}>
            <Icon icon={faMinus} /> Diminuir fonte
          </button>
          <button
            type="button"
            className="a11y-toolbar__action"
            onClick={toggleHighContrast}
            aria-pressed={highContrast}
          >
            <Icon icon={faCircleHalfStroke} /> Alto contraste
            {highContrast ? ' (ativo)' : ''}
          </button>
        </div>
      ) : null}
    </div>
  );
}
