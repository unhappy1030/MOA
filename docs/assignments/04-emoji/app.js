// 이 파일은 고치지 않아요. 화면과 task.js 의 함수를 이어 주는 코드입니다.
import { listMyEntries } from './fake-api.js';
import { el, entryCard } from './ui.js';
import { nextEmoji, buildEmojiPicker, saveEmoji } from './task.js';

const emojis = ['😀', '🥰', '😢', '😡', '😴', '🎉', '📚', '☕'];
const app = document.getElementById('app');
app.className = 'my-page';
const feed = el('div', { class: 'feed' });
app.append(el('h1', {}, '내 일기'), feed);

function myCard(entry) {
  const card = entryCard(entry);
  const originalTitle = card.querySelector('h3');
  const emojiButton = el('button', {
    type: 'button',
    class: 'entry-emoji-button',
    'aria-label': entry.emoji ? '이모티콘 바꾸기' : '이모티콘 고르기',
    onclick: () => togglePicker(card, entry),
  }, entry.emoji || '＋');
  originalTitle.replaceWith(el('h3', { class: 'entry-title' }, emojiButton, entry.title));
  return card;
}

function togglePicker(card, entry) {
  const currentPicker = card.querySelector('.emoji-picker');
  if (currentPicker) {
    currentPicker.remove();
    return;
  }

  let picker;
  const onPick = async picked => {
    const next = nextEmoji(entry.emoji, picked);
    if (next === undefined) {
      console.warn('nextEmoji 가 아직 이모티콘 값을 돌려주지 않아요.');
      return;
    }
    picker.remove();
    try {
      const updated = await saveEmoji(entry, next);
      if (updated === undefined) {
        console.warn('saveEmoji 가 아직 고친 글을 돌려주지 않아요.');
        return;
      }
      card.replaceWith(myCard(updated));
    } catch (err) {
      console.warn('이모티콘을 저장하지 못했어요.', err);
    }
  };

  picker = buildEmojiPicker(emojis, onPick);
  if (picker === undefined) {
    console.warn('buildEmojiPicker 가 아직 선택창을 돌려주지 않아요.');
    return;
  }
  card.append(picker);
}

const entries = await listMyEntries();
feed.append(...entries.map(myCard));
