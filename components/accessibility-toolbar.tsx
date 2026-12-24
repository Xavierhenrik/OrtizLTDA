'use client';

import { faCircleHalfStroke, faMinus, faPlus, faUniversalAccess } from '@fortawesome/free-solid-svg-icons';
import { useEffect, useId, useState } from 'react';
import { Icon } from '@/components/icon';
import { applyPreferences, updatePreferences, usePreferences } from '@/lib/accessibility';

export function AccessibilityToolbar() {
  const preferences = usePreferences();
  const { fontStep, highContrast } = preferences;
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => applyPreferences(preferences), [preferences]);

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
          <button
            type="button"
            className="a11y-toolbar__action"
            onClick={() => updatePreferences({ fontStep: fontStep + 1 })}
          >
            <Icon icon={faPlus} /> Aumentar fonte
          </button>
          <button
            type="button"
            className="a11y-toolbar__action"
            onClick={() => updatePreferences({ fontStep: fontStep - 1 })}
          >
            <Icon icon={faMinus} /> Diminuir fonte
          </button>
          <button
            type="button"
            className="a11y-toolbar__action"
            onClick={() => updatePreferences({ highContrast: !highContrast })}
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
