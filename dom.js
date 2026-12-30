/** Tiny element builder. Strings become text nodes, so player text is never parsed as HTML. */
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'svg') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v); }
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== false)); return e;
}
