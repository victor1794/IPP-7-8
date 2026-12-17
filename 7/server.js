const express = require('express');
const { buildSchema } = require('graphql');
const { createHandler } = require('graphql-http/lib/use/express');
const fs = require('node:fs');
const path = require('node:path');

const file = process.env.DATA_FILE || path.join(__dirname, 'data', 'books.json');
const port = Number(process.env.PORT || 4000);
const read = () => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = books => fs.writeFileSync(file, JSON.stringify(books, null, 2) + '\n', 'utf8');
const required = (value, label) => {
  if (!value || !value.trim()) throw new Error(`${label} не может быть пустым`);
  return value.trim();
};

const root = {
  books: ({ genre }) => read().filter(book => !genre || book.genre.toLowerCase() === genre.toLowerCase()),
  book: ({ id }) => read().find(book => book.id === id) || null,
  addBook: ({ name, genre, authorName }) => {
    const books = read();
    const book = {
      id: String(Math.max(0, ...books.map(item => Number(item.id))) + 1),
      name: required(name, 'Название'), genre: required(genre, 'Жанр'),
      author: { name: required(authorName, 'Имя автора') }
    };
    books.push(book); write(books); return book;
  },
  updateBook: ({ id, name, genre, authorName }) => {
    const books = read();
    const index = books.findIndex(book => book.id === id);
    if (index < 0) return null;
    books[index] = { id, name: required(name, 'Название'), genre: required(genre, 'Жанр'), author: { name: required(authorName, 'Имя автора') } };
    write(books); return books[index];
  },
  deleteBook: ({ id }) => {
    const books = read();
    const remaining = books.filter(book => book.id !== id);
    if (remaining.length === books.length) return false;
    write(remaining); return true;
  }
};

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.all('/graphql', createHandler({ schema: buildSchema(fs.readFileSync(path.join(__dirname, 'schema.graphql'), 'utf8')), rootValue: root }));
app.listen(port, '127.0.0.1', () => console.log(`GraphQL server listening at http://localhost:${port}/graphql`));
