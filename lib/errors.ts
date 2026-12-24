/** Erro previsto: a mensagem pode ir para a tela. Qualquer outro vira 500 genérico e fica só no log. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}
