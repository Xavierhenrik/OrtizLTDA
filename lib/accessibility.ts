'use client';

import { useSyncExternalStore } from 'react';

export type AccessibilityPreferences = { fontStep: number; highContrast: boolean };

const DEFAULTS: AccessibilityPreferences = { fontStep: 0, highContrast: false };
const FONT_KEY = 'ortiz-a11y-font-step';
const CONTRAST_KEY = 'ortiz-a11y-high-contrast';
const FONT_STEP_SCALE = 0.0625;

const clampStep = (step: number) => Math.min(4, Math.max(-2, step));

const listeners = new Set<() => void>();
let current: AccessibilityPreferences | null = null;

function load(): AccessibilityPreferences {
  try {
    return {
      fontStep: clampStep(Number.parseInt(localStorage.getItem(FONT_KEY) ?? '0', 10) || 0),
      highContrast: localStorage.getItem(CONTRAST_KEY) === '1',
    };
  } catch {
    // Navegação privada pode bloquear o localStorage: vale o padrão.
    return DEFAULTS;
  }
}

const getSnapshot = () => (current ??= load());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function applyPreferences({ fontStep, highContrast }: AccessibilityPreferences) {
  const root = document.documentElement;
  root.style.setProperty('--a11y-font-scale', String(1 + fontStep * FONT_STEP_SCALE));
  root.classList.toggle('high-contrast', highContrast);
}

export function updatePreferences(change: Partial<AccessibilityPreferences>) {
  const next = { ...getSnapshot(), ...change };
  current = { ...next, fontStep: clampStep(next.fontStep) };
  try {
    localStorage.setItem(FONT_KEY, String(current.fontStep));
    localStorage.setItem(CONTRAST_KEY, current.highContrast ? '1' : '0');
  } catch {
    // Sem armazenamento, a escolha vale só até recarregar.
  }
  listeners.forEach((listener) => listener());
}

/** O servidor não conhece a escolha do visitante, então o HTML sai com o padrão. */
export const usePreferences = () => useSyncExternalStore(subscribe, getSnapshot, () => DEFAULTS);
