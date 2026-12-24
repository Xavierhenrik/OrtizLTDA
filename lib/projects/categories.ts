export const PROJECT_CATEGORIES = [
  { value: 'residencial', label: 'Residencial' },
  { value: 'comercial', label: 'Comercial' },
  { value: 'industrial', label: 'Industrial' },
  { value: 'instalacoes-rurais', label: 'Instalações Rurais' },
] as const;

/** Categoria desconhecida aparece como está gravada, em vez de sumir. */
export function categoryLabel(value: string): string {
  return PROJECT_CATEGORIES.find((category) => category.value === value)?.label ?? value;
}
