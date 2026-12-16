/**
 * AI provider boundary.
 * Do not return fabricated answers as if they came from Lightchain.
 * Implement this interface only after program approval and receipt of official API access.
 */
export class AIProviderNotConfiguredError extends Error {
  constructor() {
    super('The Lightchain AI provider has not been configured yet.');
    this.name = 'AIProviderNotConfiguredError';
  }
}

export async function askGuide(_question, _context = []) {
  throw new AIProviderNotConfiguredError();
}