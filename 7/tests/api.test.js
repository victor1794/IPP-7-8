const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'graphql-books-'));
const dataFile = path.join(temp, 'books.json');
fs.copyFileSync(path.join(__dirname, '..', 'data', 'books.json'), dataFile);
const port = 4107;
let server;
async function graph(query, variables) {
  const response = await fetch(`http://127.0.0.1:${port}/graphql`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  return { status: response.status, body: await response.json() };
}
test.before(async () => {
  server = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(port), DATA_FILE: dataFile }, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}/`)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('GraphQL server did not start');
});
test.after(() => { server?.kill(); fs.rmSync(temp, { recursive: true, force: true }); });

test('all books, selected fields, nested author and genre filter', async () => {
  const all = await graph('{ books { id name genre author { name } } }');
  assert.equal(all.body.data.books.length, 3);
  assert.equal(all.body.data.books[0].author.name, 'Михаил Булгаков');
  const selected = await graph('{ books { name } }');
  assert.deepEqual(Object.keys(selected.body.data.books[0]), ['name']);
  const filtered = await graph('{ books(genre: "Роман") { id } }');
  assert.equal(filtered.body.data.books.length, 2);
});
test('book by ID and missing book', async () => {
  assert.equal((await graph('{ book(id: "2") { name } }')).body.data.book.name, 'Пикник на обочине');
  assert.equal((await graph('{ book(id: "999") { id } }')).body.data.book, null);
});
test('create, update, query persisted value, delete', async () => {
  const created = await graph('mutation { addBook(name:"Тестовая книга",genre:"Тест",authorName:"Автор Теста") { id name } }');
  const id = created.body.data.addBook.id;
  assert.equal((await graph(`{ book(id:"${id}") { name } }`)).body.data.book.name, 'Тестовая книга');
  const updated = await graph(`mutation { updateBook(id:"${id}",name:"Новая книга",genre:"Проза",authorName:"Новый Автор") { name author { name } } }`);
  assert.equal(updated.body.data.updateBook.author.name, 'Новый Автор');
  assert.equal((await graph(`{ book(id:"${id}") { name } }`)).body.data.book.name, 'Новая книга');
  assert.equal((await graph(`mutation { deleteBook(id:"${id}") }`)).body.data.deleteBook, true);
  assert.equal((await graph(`{ book(id:"${id}") { id } }`)).body.data.book, null);
});
test('required field and empty input rejected', async () => {
  assert.ok((await graph('mutation { addBook(name:"X",genre:"Y") { id } }')).body.errors);
  assert.ok((await graph('mutation { addBook(name:"",genre:"Y",authorName:"Z") { id } }')).body.errors);
});
