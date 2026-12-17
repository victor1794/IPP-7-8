document.getElementById('run').onclick = async () => {
  const result = document.getElementById('result');
  try {
    const response = await fetch('/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: document.getElementById('query').value }) });
    result.textContent = JSON.stringify(await response.json(), null, 2);
  } catch (error) { result.textContent = error.message; }
};
document.getElementById('run').click();
