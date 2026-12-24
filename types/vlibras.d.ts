export {};

declare global {
  interface Window {
    VLibras?: {
      Widget: new (baseUrl: string) => unknown;
    };
  }
}

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- a declaração precisa repetir o parâmetro
  interface HTMLAttributes<T> {
    vw?: string | boolean;
    'vw-access-button'?: string | boolean;
    'vw-plugin-wrapper'?: string | boolean;
  }
}
