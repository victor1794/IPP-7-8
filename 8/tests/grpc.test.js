const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { grpc, createClient, call } = require('../grpc-client');

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'grpc-products-'));
const dataFile = path.join(temp, 'products.json');
fs.copyFileSync(path.join(__dirname, '..', 'data', 'products.json'), dataFile);
const address = '127.0.0.1:51051';
const client = createClient(address);
let server;
test.before(async () => {
  server = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, GRPC_ADDRESS: address, DATA_FILE: dataFile }, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    try { await call(client, 'ListProducts', {}); return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('gRPC server did not start');
});
test.after(() => { client.close(); server?.kill(); fs.rmSync(temp, { recursive: true, force: true }); });

test('server available and initial list returned over gRPC', async () => {
  const list = await call(client, 'ListProducts', {});
  assert.equal(list.products.length, 3);
  assert.equal(list.products[0].name, 'Молоко');
});
test('create, get, update, purchase, unpurchase and delete persist', async () => {
  const created = await call(client, 'CreateProduct', { name: 'Чай', quantity: 2 });
  assert.equal(created.completed, false);
  const id = created.id;
  assert.equal((await call(client, 'ListProducts', {})).products.length, 4);
  assert.equal((await call(client, 'GetProduct', { id })).name, 'Чай');
  const updated = await call(client, 'UpdateProduct', { id, name: 'Чёрный чай', quantity: 3 });
  assert.equal(updated.quantity, 3);
  assert.equal((await call(client, 'GetProduct', { id })).name, 'Чёрный чай');
  assert.equal((await call(client, 'SetPurchased', { id, completed: true })).completed, true);
  assert.equal((await call(client, 'GetProduct', { id })).completed, true);
  assert.equal((await call(client, 'SetPurchased', { id, completed: false })).completed, false);
  assert.equal((await call(client, 'DeleteProduct', { id })).deleted, true);
  assert.equal((await call(client, 'ListProducts', {})).products.length, 3);
});
test('missing ID returns NOT_FOUND', async () => {
  await assert.rejects(call(client, 'GetProduct', { id: '999' }), error => error.code === grpc.status.NOT_FOUND);
  await assert.rejects(call(client, 'DeleteProduct', { id: '999' }), error => error.code === grpc.status.NOT_FOUND);
});
test('invalid quantity and empty name return INVALID_ARGUMENT', async () => {
  await assert.rejects(call(client, 'CreateProduct', { name: 'Тест', quantity: 0 }), error => error.code === grpc.status.INVALID_ARGUMENT);
  await assert.rejects(call(client, 'UpdateProduct', { id: '1', name: 'Тест', quantity: -2 }), error => error.code === grpc.status.INVALID_ARGUMENT);
  await assert.rejects(call(client, 'CreateProduct', { name: '', quantity: 1 }), error => error.code === grpc.status.INVALID_ARGUMENT);
});
