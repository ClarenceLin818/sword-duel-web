// Makes the elements that a page of the menu draws by itself: el with text, drawn with a picture.
export const el = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
};
export const drawn = (className, html) => {
  const element = el('span', className);
  element.innerHTML = html;
  return element;
};
