const $ = id => document.getElementById(id);
let current = [];
async function graph(query, variables = {}) {
  const response = await fetch('/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const result = await response.json();
  if (result.errors) throw new Error(result.errors[0].message);
  return result.data;
}
function status(message) { $('status').textContent = message; }
function reset() { $('book-form').reset(); $('book-id').value = ''; $('form-title').textContent = 'Добавить книгу'; $('save').textContent = 'Добавить'; $('cancel').hidden = true; }
async function load() {
  try {
    current = (await graph('query { books { id name genre author { name } } }')).books;
    $('books').replaceChildren();
    for (const book of current) {
      const card = document.createElement('article');
      const title = document.createElement('strong'); title.textContent = book.name;
      const detail = document.createElement('span'); detail.textContent = `${book.genre} · ${book.author.name}`;
      const edit = document.createElement('button'); edit.textContent = 'Изменить'; edit.className = 'secondary'; edit.onclick = () => { $('book-id').value = book.id; $('name').value = book.name; $('genre').value = book.genre; $('author').value = book.author.name; $('form-title').textContent = 'Изменить книгу'; $('save').textContent = 'Сохранить'; $('cancel').hidden = false; window.scrollTo(0, 0); };
      const remove = document.createElement('button'); remove.textContent = 'Удалить'; remove.className = 'danger'; remove.onclick = async () => { if (!confirm(`Удалить «${book.name}»?`)) return; try { await graph('mutation($id: ID!) { deleteBook(id: $id) }', { id: book.id }); status('Книга удалена'); await load(); } catch (error) { status(error.message); } };
      card.append(title, detail, edit, remove); $('books').append(card);
    }
    if (!current.length) status('Книг пока нет.');
  } catch (error) { status(error.message); }
}
$('book-form').onsubmit = async event => {
  event.preventDefault();
  const variables = { name: $('name').value, genre: $('genre').value, authorName: $('author').value };
  try {
    if ($('book-id').value) await graph('mutation($id: ID!, $name: String!, $genre: String!, $authorName: String!) { updateBook(id: $id, name: $name, genre: $genre, authorName: $authorName) { id } }', { id: $('book-id').value, ...variables });
    else await graph('mutation($name: String!, $genre: String!, $authorName: String!) { addBook(name: $name, genre: $genre, authorName: $authorName) { id } }', variables);
    status('Сохранено'); reset(); await load();
  } catch (error) { status(error.message); }
};
$('cancel').onclick = reset; $('refresh').onclick = load; load();
