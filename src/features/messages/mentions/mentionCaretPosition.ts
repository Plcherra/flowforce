const MIRROR_PROPS = [
  "direction",
  "boxSizing",
  "width",
  "height",
  "overflowX",
  "overflowY",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "fontStretch",
  "fontSize",
  "fontFamily",
  "lineHeight",
  "textAlign",
  "textTransform",
  "textIndent",
  "textDecoration",
  "letterSpacing",
  "wordSpacing",
  "tabSize",
] as const;

export type MentionPickerAnchor = {
  left: number;
  bottom: number;
};

export function measureTextareaCaretAnchor(
  textarea: HTMLTextAreaElement,
  caretIndex: number,
): MentionPickerAnchor {
  const style = window.getComputedStyle(textarea);
  const mirror = document.createElement("div");
  mirror.setAttribute("aria-hidden", "true");
  mirror.style.position = "absolute";
  mirror.style.visibility = "hidden";
  mirror.style.whiteSpace = "pre-wrap";
  mirror.style.wordWrap = "break-word";
  mirror.style.top = "0";
  mirror.style.left = "-9999px";

  for (const prop of MIRROR_PROPS) {
    mirror.style[prop] = style[prop];
  }

  const before = textarea.value.substring(0, caretIndex);
  const after = textarea.value.substring(caretIndex) || ".";

  const textNode = document.createTextNode(before);
  const marker = document.createElement("span");
  marker.textContent = after;
  mirror.append(textNode, marker);
  document.body.appendChild(mirror);

  const left = marker.offsetLeft - textarea.scrollLeft;
  const bottom =
    marker.offsetTop + marker.offsetHeight - textarea.scrollTop;

  document.body.removeChild(mirror);

  return { left, bottom };
}