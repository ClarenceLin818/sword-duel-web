// Makes the elements that a page of the menu draws by itself: el with text, drawn with a picture.
export const el = (tag, cls, txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
};
export const drawn = (cls, html) => {
  const e = el('span', cls);
  e.innerHTML = html;
  return e;
};
