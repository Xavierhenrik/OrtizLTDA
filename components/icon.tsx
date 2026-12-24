import type { IconDefinition } from '@fortawesome/fontawesome-common-types';

type IconProps = {
  icon: IconDefinition;
  spin?: boolean;
};

/**
 * Desenha o ícone como SVG embutido, no lugar da fonte inteira do Font Awesome via CDN.
 * Só os ícones importados entram no bundle. São decorativos: o texto acessível fica no elemento pai.
 */
export function Icon({ icon, spin = false }: IconProps) {
  const [width, height, , , path] = icon.icon;
  return (
    <svg
      className={spin ? 'icon icon--spin' : 'icon'}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      <path fill="currentColor" d={Array.isArray(path) ? path.join(' ') : path} />
    </svg>
  );
}
