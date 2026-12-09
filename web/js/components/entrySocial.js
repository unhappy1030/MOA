// 이 파일이 하는 일: 글 아래에 '읽었어요' 도장과 댓글을 보여 주고, DB 준비 전에는 안내만 보여 준다.
import { listComments, addComment, deleteComment, listStamps, toggleStamp } from '../api/social.js';
import { NotReadyError } from '../api/notReady.js';
import { el, formatDate, groupColor } from '../ui.js';

const displayName = (person, fallback = '이름 없는 사람') => person?.display_name || fallback;

export function entrySocial(entry, { me } = {}) {
  const mine = me?.id === entry.author_id;
  const section = el('section', { class: 'entry-social', 'aria-label': '댓글과 읽었어요 도장', style: `--social-color:${groupColor(entry.groups?.[0]?.id || entry.id)}` });
  const stampArea = el('div', { class: 'entry-social__stamp-area' });
  const commentArea = el('div', { class: 'entry-social__comments' });
  const message = el('p', { class: 'entry-social__message', role: 'status' });
  const comments = [];
  let stamps = [];

  function notice() {
    section.replaceChildren(el('p', { class: 'entry-social__not-ready', role: 'status' }, '댓글과 도장은 곧 열려요.'));
  }

  function report(error) {
    if (error instanceof NotReadyError) return notice();
    message.textContent = '잠시 문제가 생겼어요. 다시 시도해 주세요.';
  }

  function renderStamps() {
    const stamped = stamps.some((stamp) => stamp.user_id === me?.id);
    const names = stamps.map((stamp) => displayName(stamp.user, stamp.user_id === me?.id ? me?.name || '나' : '이름 없는 사람'));
    const count = el('p', { class: 'entry-social__stamp-count' }, `${stamps.length}명이 읽었어요`);
    const people = el('p', { class: 'entry-social__stamp-people' }, names.length ? names.join(' · ') : '첫 도장을 기다리고 있어요.');
    stampArea.replaceChildren(
      el('div', { class: 'entry-social__stamp-copy' },
        el('p', { class: 'entry-social__eyebrow' }, '함께 읽기'),
        count,
        people),
    );
    if (mine || !me?.id) return;
    const button = el('button', { type: 'button', class: `entry-social__stamp${stamped ? ' is-stamped' : ''}`, 'aria-pressed': String(stamped) }, '읽었어요');
    button.addEventListener('click', async () => {
      button.disabled = true;
      message.textContent = '';
      try {
        const nowStamped = await toggleStamp(entry.id);
        stamps = nowStamped
          ? [...stamps.filter((stamp) => stamp.user_id !== me.id), { user_id: me.id, created_at: new Date().toISOString(), user: { display_name: me.name || '나' } }]
          : stamps.filter((stamp) => stamp.user_id !== me.id);
        renderStamps();
        if (nowStamped) stampArea.querySelector('.entry-social__stamp')?.classList.add('is-arriving');
      } catch (error) {
        button.disabled = false;
        report(error);
      }
    });
    stampArea.append(button);
  }

  function renderComments() {
    const list = el('ol', { class: 'entry-social__comment-list' });
    for (const comment of comments) {
      const ownComment = comment.author_id === me?.id;
      const item = el('li', { class: `entry-social__comment${comment.pending ? ' is-pending' : ''}` },
        el('div', { class: 'entry-social__comment-head' },
          el('strong', {}, displayName(comment.author, ownComment ? me?.name || '나' : '이름 없는 사람')),
          el('time', { datetime: comment.created_at }, formatDate(comment.created_at)),
          ownComment && !comment.pending ? el('button', { type: 'button', class: 'entry-social__delete' }, '삭제') : null),
        el('p', { class: 'entry-social__comment-body' }, comment.body));
      const remove = item.querySelector('.entry-social__delete');
      remove?.addEventListener('click', async () => {
        remove.disabled = true;
        message.textContent = '';
        try {
          await deleteComment(comment.id);
          comments.splice(comments.indexOf(comment), 1);
          renderComments();
        } catch (error) {
          remove.disabled = false;
          report(error);
        }
      });
      list.append(item);
    }
    const empty = el('p', { class: 'entry-social__empty' }, '아직 댓글이 없어요. 첫 마음을 남겨 주세요.');
    commentArea.replaceChildren(
      el('div', { class: 'entry-social__comments-head' },
        el('h2', {}, '댓글'),
        el('span', {}, `${comments.length}개`)),
      comments.length ? list : empty,
    );
  }

  const textarea = el('textarea', { id: `entry-social-comment-${entry.id}`, maxlength: '300', rows: '3', placeholder: '이 기록에 마음을 남겨 보세요.' });
  const counter = el('span', { class: 'entry-social__counter' }, '0 / 300');
  const submit = el('button', { type: 'submit', disabled: true }, '댓글 남기기');
  const form = el('form', { class: 'entry-social__form' },
    el('label', { for: textarea.id }, '마음 남기기'),
    textarea,
    el('div', { class: 'entry-social__form-foot' }, counter, submit));

  textarea.addEventListener('input', () => {
    counter.textContent = `${textarea.value.length} / 300`;
    submit.disabled = !textarea.value.trim() || textarea.value.length > 300;
  });
  textarea.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = textarea.value.trim();
    if (!body || body.length > 300 || submit.disabled) return;
    submit.disabled = true;
    message.textContent = '';
    const pending = { id: `pending-${Date.now()}`, body, created_at: new Date().toISOString(), author_id: me?.id, author: { display_name: me?.name || '나' }, pending: true };
    comments.push(pending);
    renderComments();
    textarea.value = '';
    counter.textContent = '0 / 300';
    try {
      const saved = await addComment(entry.id, body);
      Object.assign(pending, saved, { author: { display_name: me?.name || '나' }, pending: false });
      renderComments();
    } catch (error) {
      comments.splice(comments.indexOf(pending), 1);
      renderComments();
      textarea.value = body;
      counter.textContent = `${body.length} / 300`;
      submit.disabled = false;
      report(error);
    }
  });

  section.append(
    el('div', { class: 'entry-social__loading', role: 'status' }, '함께 남긴 마음을 불러오는 중…'),
  );
  Promise.all([listStamps(entry.id), listComments(entry.id)])
    .then(([loadedStamps, loadedComments]) => {
      stamps = loadedStamps || [];
      comments.push(...(loadedComments || []));
      renderStamps();
      renderComments();
      section.replaceChildren(stampArea, commentArea, form, message);
    })
    .catch((error) => {
      if (error instanceof NotReadyError) notice();
      else section.replaceChildren(el('p', { class: 'entry-social__not-ready', role: 'alert' }, '댓글과 도장을 불러오지 못했어요. 잠시 후 다시 열어 주세요.'));
    });
  return section;
}
