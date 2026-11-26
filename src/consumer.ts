import type { Models } from './generated/contract.js';

// the schema is { '[string]': 'number' }, so a price per currency code must be assignable
export const price: Models.public_Tariff['price'] = { USD: 10 };
