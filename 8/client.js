const express = require('express');
const path = require('node:path');
const { createClient, call } = require('./grpc-client');
const grpcClient = createClient();
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
const route = (method, endpoint, rpc, build) => app[method](endpoint, async (req, res) => {
  try { res.json(await call(grpcClient, rpc, build(req))); }
  catch (error) { res.status(error.code === 5 ? 404 : error.code === 3 ? 400 : 503).json({ error: error.details || error.message }); }
});
route('get', '/api/products', 'ListProducts', () => ({}));
route('get', '/api/products/:id', 'GetProduct', req => ({ id: req.params.id }));
route('post', '/api/products', 'CreateProduct', req => ({ name: req.body.name, quantity: req.body.quantity }));
route('put', '/api/products/:id', 'UpdateProduct', req => ({ id: req.params.id, name: req.body.name, quantity: req.body.quantity }));
route('delete', '/api/products/:id', 'DeleteProduct', req => ({ id: req.params.id }));
route('patch', '/api/products/:id/purchased', 'SetPurchased', req => ({ id: req.params.id, completed: req.body.completed }));
const port = Number(process.env.CLIENT_PORT || 3000);
app.listen(port, '127.0.0.1', () => console.log(`Shopping client listening at http://localhost:${port}`));
