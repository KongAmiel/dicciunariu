// Public blog list and post pages. Nothing here runs unless the visitor opens
// #/blog or #/post/<slug>, so the dictionary stays fast.
import * as sb from './supabase.js';
import { h, formatDate } from './ui.js';
import { markdownToHtml, plainText } from './markdown.js';

const FIELDS = 'select=slug,title,body,cover_image,published_at,created_at&published=eq.true&order=published_at.desc';

function coverUrl(path) {
  return path ? sb.publicUrl('blog-images', path) : '';
}

export async function renderBlog(view, opts = {}) {
  const alive = opts.alive || (() => true);
  const box = h('div', { class: 'blog' });
  if (!sb.configured()) {
    view.append(h('p', { class: 'empty', text: 'The blog is not switched on yet.' }));
    return;
  }
  box.append(h('h1', { class: 'page-title', text: 'Blog' }), h('p', { class: 'note', text: 'Loading posts…' }));
  view.append(box);

  let posts = [];
  try {
    posts = await sb.select('posts', FIELDS);
  } catch (err) {
    if (!alive()) return;
    box.replaceChildren(
      h('h1', { class: 'page-title', text: 'Blog' }),
      h('p', { class: 'empty', text: 'Could not load the blog. ' + err.message })
    );
    return;
  }
  if (!alive()) return;

  box.replaceChildren(
    h('h1', { class: 'page-title', text: 'Blog' }),
    h('p', { class: 'lede', text: 'Notes on Kapampángan words and on this dictionary.' })
  );

  if (!posts.length) {
    box.append(h('p', { class: 'empty', text: 'No posts yet.' }));
    return;
  }

  const list = h('div', { class: 'post-list' });
  for (const post of posts) {
    const text = plainText(post.body || '');
    const cover = coverUrl(post.cover_image);
    list.append(
      h(
        'a',
        { class: 'post-card', href: '#/post/' + encodeURIComponent(post.slug) },
        cover ? h('img', { class: 'post-card-cover', src: cover, alt: '', loading: 'lazy' }) : null,
        h(
          'div',
          { class: 'post-card-body' },
          h('div', { class: 'post-date', text: formatDate(post.published_at || post.created_at) }),
          h('h2', { class: 'post-card-title', text: post.title }),
          text ? h('p', { class: 'post-card-excerpt', text: text.slice(0, 170) + (text.length > 170 ? '…' : '') }) : null
        )
      )
    );
  }
  box.append(list);
}

export async function renderPost(view, slug, opts = {}) {
  const alive = opts.alive || (() => true);
  if (!sb.configured()) {
    view.append(h('p', { class: 'empty', text: 'The blog is not switched on yet.' }));
    return;
  }
  view.append(h('p', { class: 'note', text: 'Loading post…' }));
  let rows = [];
  try {
    rows = await sb.select(
      'posts',
      'select=*&published=eq.true&slug=eq.' + encodeURIComponent(slug) + '&limit=1'
    );
  } catch (err) {
    if (!alive()) return;
    view.replaceChildren(h('p', { class: 'empty', text: 'Could not load this post. ' + err.message }));
    return;
  }
  if (!alive()) return;
  const post = rows && rows[0];
  if (!post) {
    view.replaceChildren(
      h('a', { class: 'back', href: '#/blog' }, '← Blog'),
      h('p', { class: 'empty', text: 'This post does not exist, or it is not published.' })
    );
    return;
  }

  const cover = coverUrl(post.cover_image);
  const wrap = h(
    'article',
    { class: 'post' },
    h('a', { class: 'back', href: '#/blog' }, '← Blog'),
    h('h1', { class: 'post-title', text: post.title }),
    h('div', { class: 'post-date', text: formatDate(post.published_at || post.created_at) }),
    cover ? h('img', { class: 'post-cover', src: cover, alt: '' }) : null,
    h('div', { class: 'prose post-body', html: markdownToHtml(post.body || '') })
  );
  view.replaceChildren(wrap);
}
