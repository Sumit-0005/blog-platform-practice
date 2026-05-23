const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const authToggleText = document.getElementById('authToggleText');
const authSubmitButton = document.getElementById('authSubmitButton');
const registerNameField = document.getElementById('registerNameField');
const userBadge = document.getElementById('userBadge');
const logoutButton = document.getElementById('logoutButton');
const postForm = document.getElementById('postForm');
const composerTitle = document.getElementById('composerTitle');
const postTitle = document.getElementById('postTitle');
const postContent = document.getElementById('postContent');
const cancelEditButton = document.getElementById('cancelEditButton');
const postsContainer = document.getElementById('postsContainer');

const API_BASE = '/api';

let authMode = 'login';
let editingPostId = null;
let currentUser = null;
let token = localStorage.getItem('blog-token');

function setLoading(isLoading) {
  authSubmitButton.disabled = isLoading;
  authSubmitButton.textContent = isLoading ? 'Please wait...' : authMode === 'login' ? 'Login' : 'Register';
}

function saveAuth(newToken, user) {
  token = newToken;
  currentUser = user;
  localStorage.setItem('blog-token', newToken);
  localStorage.setItem('blog-user', JSON.stringify(user));
}

function clearAuth() {
  token = null;
  currentUser = null;
  localStorage.removeItem('blog-token');
  localStorage.removeItem('blog-user');
}

function renderAuthState() {
  if (token && currentUser) {
    userBadge.classList.remove('hidden');
    userBadge.textContent = `Signed in as ${currentUser.name}`;
    logoutButton.classList.remove('hidden');
    authForm.classList.add('hidden');
    authTitle.textContent = 'Signed in';
    authToggleText.classList.add('hidden');
    postForm.querySelectorAll('input, textarea').forEach((field) => field.disabled = false);
  } else {
    userBadge.classList.add('hidden');
    logoutButton.classList.add('hidden');
    authForm.classList.remove('hidden');
    authTitle.textContent = authMode === 'login' ? 'Sign in' : 'Create an account';
    authToggleText.classList.remove('hidden');
    authToggleText.textContent = authMode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign in';
    postForm.querySelectorAll('input, textarea').forEach((field) => field.disabled = true);
  }
}

function setEditMode(post) {
  editingPostId = post._id;
  composerTitle.textContent = `Editing: ${post.title}`;
  postTitle.value = post.title;
  postContent.value = post.content;
  cancelEditButton.classList.remove('hidden');
  postTitle.focus();
}

function clearEditMode() {
  editingPostId = null;
  composerTitle.textContent = 'Create a new post';
  postTitle.value = '';
  postContent.value = '';
  cancelEditButton.classList.add('hidden');
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || 'Request failed');
  }

  return data;
}

async function fetchPosts() {
  const posts = await api('/posts');
  renderPosts(posts);
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function createCommentsHtml(postId, existingComments = []) {
  const comments = existingComments || [];
  return `
    <div class="comments-box">
      <strong>Comments (${comments.length})</strong>
      <div class="comments-list">
        ${comments.length === 0 ? '<p class="hint">No comments yet. Be the first to join the discussion.</p>' : comments.map((comment) => `
          <div class="comment-item">
            <div class="comment-author">
              <span>${comment.author?.name || 'Anonymous'}</span>
              <span>${formatDate(comment.createdAt)}</span>
            </div>
            <div class="comment-body">${comment.content}</div>
          </div>
        `).join('')}
      </div>
      ${token ? `
        <form class="stacked-form" data-comment-form="${postId}">
          <div class="field">
            <label>Add a comment</label>
            <textarea rows="3" data-comment-input="${postId}" placeholder="Share your thoughts"></textarea>
          </div>
          <button type="submit" class="secondary-btn">Post comment</button>
        </form>
      ` : '<p class="hint">Sign in to leave a comment.</p>'}
    </div>
  `;
}

async function loadComments(postId) {
  const comments = await api(`/comments/${postId}`);
  const wrapper = document.querySelector(`[data-comments-wrapper="${postId}"]`);
  if (!wrapper) {
    return;
  }

  wrapper.innerHTML = createCommentsHtml(postId, comments);
  attachCommentEvents(postId);
}

function attachCommentEvents(postId) {
  const form = document.querySelector(`[data-comment-form="${postId}"]`);
  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const textarea = form.querySelector(`[data-comment-input="${postId}"]`);
    const content = textarea.value.trim();

    if (!content) {
      return;
    }

    try {
      await api(`/comments/${postId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
      textarea.value = '';
      await loadComments(postId);
      await fetchPosts();
    } catch (error) {
      alert(error.message);
    }
  });
}

function renderPosts(posts) {
  if (!posts.length) {
    postsContainer.innerHTML = '<p class="hint">No posts yet. Create the first one to get started.</p>';
    return;
  }

  postsContainer.innerHTML = posts.map((post) => `
    <article class="post-card">
      <div class="post-meta">
        <span>${post.author?.name || 'Unknown author'}</span>
        <span>${formatDate(post.createdAt)}</span>
      </div>
      <h3>${post.title}</h3>
      <p class="post-content">${post.content}</p>
      <div class="actions-row">
        ${currentUser && (post.author?._id === currentUser.id || currentUser.role === 'admin') ? `
          <button class="secondary-btn" data-edit-post="${post._id}">Edit</button>
          <button class="delete-btn" data-delete-post="${post._id}">Delete</button>
        ` : ''}
      </div>
      <div data-comments-wrapper="${post._id}">${createCommentsHtml(post._id)}</div>
    </article>
  `).join('');

  posts.forEach((post) => {
    loadComments(post._id);
  });

  document.querySelectorAll('[data-edit-post]').forEach((button) => {
    button.addEventListener('click', async () => {
      const postToEdit = posts.find((item) => item._id === button.dataset.editPost);
      if (!postToEdit) {
        return;
      }
      setEditMode(postToEdit);
    });
  });

  document.querySelectorAll('[data-delete-post]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await api(`/posts/${button.dataset.deletePost}`, { method: 'DELETE' });
        clearEditMode();
        await fetchPosts();
      } catch (error) {
        alert(error.message);
      }
    });
  });
}

async function loadCurrentUser() {
  if (!token) {
    renderAuthState();
    return;
  }

  try {
    const response = await api('/auth/me');
    saveAuth(token, response.user);
  } catch (error) {
    clearAuth();
  }

  renderAuthState();
}

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const name = document.getElementById('name').value.trim();

  setLoading(true);

  try {
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
    const payload = { email, password };

    if (authMode === 'register') {
      payload.name = name;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Authentication failed');
    }

    saveAuth(data.token, data.user);
    renderAuthState();
    clearEditMode();
    await fetchPosts();
  } catch (error) {
    alert(error.message);
  } finally {
    setLoading(false);
  }
});

authToggleText.addEventListener('click', () => {
  authMode = authMode === 'login' ? 'register' : 'login';
  registerNameField.classList.toggle('hidden', authMode === 'login');
  authTitle.textContent = authMode === 'login' ? 'Sign in' : 'Create an account';
  authToggleText.textContent = authMode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign in';
  authSubmitButton.textContent = authMode === 'login' ? 'Login' : 'Register';
  authForm.reset();
});

logoutButton.addEventListener('click', () => {
  clearAuth();
  renderAuthState();
  clearEditMode();
  fetchPosts();
});

postForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title = postTitle.value.trim();
  const content = postContent.value.trim();

  if (!title || !content) {
    return;
  }

  try {
    if (editingPostId) {
      await api(`/posts/${editingPostId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
      });
    } else {
      await api('/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
      });
    }

    clearEditMode();
    await fetchPosts();
  } catch (error) {
    alert(error.message);
  }
});

cancelEditButton.addEventListener('click', () => {
  clearEditMode();
});

if (localStorage.getItem('blog-user')) {
  currentUser = JSON.parse(localStorage.getItem('blog-user'));
}

renderAuthState();
loadCurrentUser();
fetchPosts();
