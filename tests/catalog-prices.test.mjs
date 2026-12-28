import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalogPrice } from '../src/catalog-prices.js';

test('preços do catálogo conservam centavos nos formatos da interface e da API', () => {
  for (const [input, expected] of [[10000,'10000.00'],['2500,50','2500.50'],['R$ 2.500,50','2500.50'],['R$\u00a00,00','0.00'],['10.000','10000.00'],['2500.50','2500.50'],['999.999.999.999,99','999999999999.99']]) {
    assert.equal(parseCatalogPrice(input), expected);
  }
  for (const input of [null,undefined,'','  ',false,-1,'-1,00','R$ -1,00','12,345','12.34,56','1,2,3','1e2',1.001,'R$ 100.20','1000000000000','Infinity']) {
    assert.equal(parseCatalogPrice(input), null, String(input));
  }
});
