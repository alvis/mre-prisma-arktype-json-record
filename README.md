# Prisma 8 arktype JSON: record types emit invalid TypeScript

This repository reproduces a bug in `@prisma/orm-extension-arktype-json`: an arktype schema with an index signature (a record) is written into `contract.d.ts` as arktype's own notation, which is not TypeScript. The column then gets the wrong type.

The package README says `arktypeJson(schema)` "renders the schema's TypeScript expression as the column's type in `contract.d.ts`". What it actually writes is the schema's arktype `expression`: `renderArktypeJsonOutputType` returns `params.expression.trim()`. For objects, arrays, optional keys and unions the two notations happen to agree. For index signatures they differ:

| schema | arktype `expression` | TypeScript |
| --- | --- | --- |
| `type({ '[string]': 'number' })` | `{ [string]: number }` | `{ [key: string]: number }` |

## Versions

- `@prisma/orm-postgres` and `@prisma/orm-extension-arktype-json` 8.0.0-rc.24; the renderer is the same in rc.2, rc.12 and rc.25
- `prisma` 8.0.0-rc.34
- `arktype` 2.2.9; 2.0.4, 2.1.20 and 2.2.2 print the same `expression`
- `typescript` 5.9.3

## Reproduction

```sh
npm install
npx prisma contract emit
npx tsc --noEmit -p .
```

`src/contract.ts` declares one column, `price`, typed `arktypeJson(type({ '[string]': 'number' }))`, which is a price per currency code. `src/consumer.ts` assigns `{ USD: 10 }` to the emitted row type.

## Expected

`src/generated/contract.d.ts` types the column as `{ [key: string]: number }`, and `src/consumer.ts` type-checks.

## Actual

The emitted type is arktype's notation:

```ts
readonly Tariff: { readonly price: { readonly output: { [string]: number } } };
```

TypeScript reads `[string]` as a computed key whose value is `string`, which is a type and not a value (TS2693). It then types the column as `{ [x: number]: number }`, so a valid value is refused:

```text
src/consumer.ts(4,55): error TS2353: Object literal may only specify known properties, and 'USD' does not exist in type '{ [x: number]: number; }'.
src/generated/contract.d.ts(281,64): error TS2693: 'string' only refers to a type, but is being used as a value here.
src/generated/contract.d.ts(303,62): error TS2693: 'string' only refers to a type, but is being used as a value here.
```

With `skipLibCheck: true`, which most projects set, the two TS2693 errors in `contract.d.ts` go unreported. Only the misleading TS2353 at the use site is left.

## Also observed

With `skipLibCheck: false`, the emitted `DefaultLiteralValue` helper fails as well, because the extension's `CodecTypes` entry for `arktype/json@1` has `input`, `output` and `traits` but no `json` member:

```text
src/generated/contract.d.ts(272,21): error TS2536: Type '"json"' cannot be used to index type 'CodecTypes[CodecId]'.
src/generated/contract.d.ts(274,7): error TS2536: Type '"json"' cannot be used to index type 'CodecTypes[CodecId]'.
```

## Suggested fix

Render a TypeScript type rather than the arktype expression, either by generating it from the schema's JSON IR (`params.jsonIr`) or by rewriting index-signature keys (`[string]` to `[key: string]`). Add a `json` member to the `arktype/json@1` entry in `CodecTypes`.
