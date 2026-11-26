import arktypeJsonPack from '@prisma/orm-extension-arktype-json/pack';
import { arktypeJson } from '@prisma/orm-extension-arktype-json/column-types';
import { defineContract, field, model, type } from '@prisma/orm-postgres/contract-builder';
import { type as ark } from 'arktype';

// a price per currency code: an open map, i.e. a TypeScript index signature
const price = ark({ '[string]': 'number' });

export const contract = defineContract({ extensions: { arktypeJson: arktypeJsonPack } }, () => ({
  models: {
    Tariff: model('Tariff', {
      fields: {
        id: field.column(type.Uuid()).id(),
        price: field.column(arktypeJson(price)),
      },
    }).sql({ table: 'tariff' }),
  },
}));
