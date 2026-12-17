const $ = id => document.getElementById(id);
async function api(url, method = 'GET', body) {
  const response = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
  return result;
}
function status(message) { $('status').textContent = message; }
function reset() { $('product-form').reset(); $('product-id').value = ''; $('form-title').textContent = 'Добавить продукт'; $('save').textContent = 'Добавить'; $('cancel').hidden = true; }
async function load() {
  try {
    const { products } = await api('/api/products'); $('products').replaceChildren();
    for (const product of products) {
      const card = document.createElement('article'); if (product.completed) card.classList.add('done');
      const toggle = document.createElement('input'); toggle.type = 'checkbox'; toggle.checked = product.completed; toggle.setAttribute('aria-label', `Куплено: ${product.name}`);
      toggle.onchange = async () => { try { await api(`/api/products/${product.id}/purchased`, 'PATCH', { completed: toggle.checked }); status(toggle.checked ? 'Отмечено как купленное' : 'Отметка снята'); await load(); } catch (error) { status(error.message); toggle.checked = !toggle.checked; } };
      const name = document.createElement('strong'); name.textContent = product.name;
      const quantity = document.createElement('span'); quantity.textContent = `Количество: ${product.quantity}`;
      const edit = document.createElement('button'); edit.textContent = 'Изменить'; edit.className = 'secondary'; edit.onclick = () => { $('product-id').value = product.id; $('name').value = product.name; $('quantity').value = product.quantity; $('form-title').textContent = 'Изменить продукт'; $('save').textContent = 'Сохранить'; $('cancel').hidden = false; window.scrollTo(0, 0); };
      const remove = document.createElement('button'); remove.textContent = 'Удалить'; remove.className = 'danger'; remove.onclick = async () => { if (!confirm(`Удалить «${product.name}»?`)) return; try { await api(`/api/products/${product.id}`, 'DELETE'); status('Продукт удалён'); await load(); } catch (error) { status(error.message); } };
      card.append(toggle, name, quantity, edit, remove); $('products').append(card);
    }
    if (!products.length) status('Список пуст.');
  } catch (error) { status(error.message); }
}
$('product-form').onsubmit = async event => {
  event.preventDefault(); const body = { name: $('name').value, quantity: Number($('quantity').value) };
  try { const id = $('product-id').value; await api(id ? `/api/products/${id}` : '/api/products', id ? 'PUT' : 'POST', body); status('Сохранено'); reset(); await load(); } catch (error) { status(error.message); }
};
$('cancel').onclick = reset; $('refresh').onclick = load; load();
