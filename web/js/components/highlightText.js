// 이 파일이 하는 일: 검색어와 일치하는 문자열을 안전한 텍스트 노드와 mark 요소로 나눈다.
export function normalizeSearchText(value) {
  return String(value ?? '').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('ko-KR');
}

export function matchesEntryQuery(entry, query) {
  const needle = normalizeSearchText(query);
  if (!needle) return true;
  const text = `${entry.title || ''} ${entry.body || ''}`;
  return normalizeSearchText(text).includes(needle);
}

export function highlightedText(value, query) {
  const text = String(value ?? '');
  const needle = normalizeSearchText(query);
  if (!needle) return [document.createTextNode(text)];

  let folded = '';
  const starts = [];
  const ends = [];
  let offset = 0;
  for (const character of text) {
    const start = offset;
    offset += character.length;
    if (/\s/u.test(character)) {
      if (folded.endsWith(' ')) ends[ends.length - 1] = offset;
      else {
        folded += ' ';
        starts.push(start);
        ends.push(offset);
      }
      continue;
    }
    for (const lowerCharacter of character.toLocaleLowerCase('ko-KR')) {
      folded += lowerCharacter;
      starts.push(start);
      ends.push(offset);
    }
  }

  const nodes = [];
  let foldedOffset = 0;
  let textOffset = 0;
  while (foldedOffset < folded.length) {
    const index = folded.indexOf(needle, foldedOffset);
    if (index < 0) break;
    const start = starts[index];
    const end = ends[index + needle.length - 1];
    if (start < textOffset) {
      foldedOffset = index + needle.length;
      continue;
    }
    if (start > textOffset) nodes.push(document.createTextNode(text.slice(textOffset, start)));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, end);
    nodes.push(mark);
    textOffset = end;
    foldedOffset = index + needle.length;
  }
  if (!nodes.length) return [document.createTextNode(text)];
  if (textOffset < text.length) nodes.push(document.createTextNode(text.slice(textOffset)));
  return nodes;
}
