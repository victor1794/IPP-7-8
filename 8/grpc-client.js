const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('node:path');
const definition = protoLoader.loadSync(path.join(__dirname, 'shopping.proto'), { keepCase: false, defaults: true });
const ShoppingList = grpc.loadPackageDefinition(definition).shopping.ShoppingList;
function createClient(address = process.env.GRPC_ADDRESS || '127.0.0.1:50051') {
  return new ShoppingList(address, grpc.credentials.createInsecure());
}
function call(client, method, request) {
  return new Promise((resolve, reject) => client[method](request, (error, response) => error ? reject(error) : resolve(response)));
}
module.exports = { grpc, ShoppingList, createClient, call };
