const fs = require('node:fs');
const path = require('node:path');
const { grpc, ShoppingList } = require('./grpc-client');
const file = process.env.DATA_FILE || path.join(__dirname, 'data', 'products.json');
const address = process.env.GRPC_ADDRESS || '127.0.0.1:50051';
const read = () => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = products => fs.writeFileSync(file, JSON.stringify(products, null, 2) + '\n', 'utf8');
const fail = (code, message) => Object.assign(new Error(message), { code });
function valid(name, quantity) {
  if (!name || !name.trim()) throw fail(grpc.status.INVALID_ARGUMENT, 'Название обязательно');
  if (!Number.isInteger(quantity) || quantity <= 0) throw fail(grpc.status.INVALID_ARGUMENT, 'Количество должно быть положительным целым числом');
  return name.trim();
}
function find(products, id) {
  const product = products.find(item => item.id === id);
  if (!product) throw fail(grpc.status.NOT_FOUND, `Продукт ${id} не найден`);
  return product;
}
function handle(fn) { return (call, callback) => { try { callback(null, fn(call.request)); } catch (error) { callback(error); } }; }
const server = new grpc.Server();
server.addService(ShoppingList.service, {
  ListProducts: handle(() => ({ products: read() })),
  GetProduct: handle(({ id }) => find(read(), id)),
  CreateProduct: handle(({ name, quantity }) => {
    name = valid(name, quantity); const products = read();
    const product = { id: String(Math.max(0, ...products.map(item => Number(item.id))) + 1), name, quantity, completed: false };
    products.push(product); write(products); return product;
  }),
  UpdateProduct: handle(({ id, name, quantity }) => {
    name = valid(name, quantity); const products = read(); const product = find(products, id);
    product.name = name; product.quantity = quantity; write(products); return product;
  }),
  DeleteProduct: handle(({ id }) => {
    const products = read(); find(products, id); write(products.filter(item => item.id !== id)); return { deleted: true };
  }),
  SetPurchased: handle(({ id, completed }) => {
    const products = read(); const product = find(products, id);
    product.completed = completed; write(products); return product;
  })
});
server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error) => {
  if (error) { console.error(error); process.exitCode = 1; return; }
  console.log(`gRPC ShoppingList listening at ${address}`);
});
process.on('SIGINT', () => server.tryShutdown(() => process.exit()));
