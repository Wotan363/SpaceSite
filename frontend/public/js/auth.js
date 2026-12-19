const API_URL = 'http://localhost:8000/api';

let currentUser = null;
let csrfToken = null;
let logoutErrorCallback = null;

const BOOKMARK_ICON =
  '<svg class="mr-2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>' +
  '</svg>';

// Replace the right-hand header area depending on whether a user is logged in
function renderHeader() {
  const headerArea = jQuery('#header-auth-area');
  if (!headerArea.length) {
    return;
  }

  // Check which page is currently open so the header buttons fit the current page
  const isLoginPage = window.location.pathname.endsWith('login-register.html');
  const isReadingListPage = window.location.pathname.endsWith('reading-list.html');

  if (currentUser) {
    // Use the uppercase first letter of the username for the round avatar badge
    const initial = currentUser.username.trim().charAt(0).toUpperCase() || '?';
    const listBtnClass = isReadingListPage ? 'btn-brand-primary' : 'btn-brand-dark';

    headerArea.html(
      '<div class="dropdown mr-3">' +
        '<button class="btn btn-link dropdown-toggle user-menu-btn d-flex align-items-center p-0 text-decoration-none" type="button" id="userMenuDropdown" data-toggle="dropdown">' +
          '<span class="user-avatar mr-2" id="header-avatar"></span>' +
          '<span id="header-username"></span>' +
        '</button>' +
        '<div class="dropdown-menu dropdown-menu-right">' +
          '<h6 class="dropdown-header" id="header-dropdown-title"></h6>' +
          '<a class="dropdown-item" href="reading-list.html">Leseliste</a>' +
          '<div class="dropdown-divider"></div>' +
          '<button type="button" class="dropdown-item text-danger" id="header-logout-btn">Abmelden</button>' +
        '</div>' +
      '</div>' +
      '<a href="reading-list.html" class="btn ' + listBtnClass + ' d-inline-flex align-items-center">' +
        BOOKMARK_ICON +
        'Leseliste' +
      '</a>'
    );

    // Fill user values
    jQuery('#header-avatar').text(initial);
    jQuery('#header-username').text(currentUser.username);
    jQuery('#header-dropdown-title').text('Angemeldet als ' + currentUser.username);
    return;
  }

  // Guest buttons
  let guestHtml = '';
  if (!isLoginPage) {
    guestHtml += '<a href="login-register.html" class="btn btn-brand-outline mr-3">Anmelden</a>';
  }
  guestHtml +=
    '<a href="login-register.html" class="btn btn-brand-dark d-inline-flex align-items-center">' +
      BOOKMARK_ICON +
      'Leseliste' +
    '</a>';

  headerArea.html(guestHtml);
}

// Store the active user and CSRF token in memory, then update header and page view
function setAuthState(user, token) {
  currentUser = user || null;
  csrfToken = token || null;
  renderHeader();

  // Safety net to keep login state synced
  if (typeof window.onAuthChanged === 'function') {
    window.onAuthChanged(currentUser);
  }
}

// Handle successful /auth/me response
function handleSessionSuccess(response) {
  setAuthState(response.user, response.csrfToken);
}

// Fall back to guest state if /auth/me fails
function handleSessionError() {
  setAuthState(null, null);
}

// Ask the backend on page load if the browser holds a valid HttpOnly session cookie
function loadSession() {
  jQuery.ajax({
    url: API_URL + '/auth/me',
    method: 'GET',
    dataType: 'json',
    // Send cookies across ports (localhost:3000 -> localhost:8000)
    xhrFields: { withCredentials: true }
  })
    .done(handleSessionSuccess)
    .fail(handleSessionError);
}

// Clear local session state and leave reading-list.html after logout
function finishLogout() {
  setAuthState(null, null);
  if (window.location.pathname.endsWith('reading-list.html')) {
    window.location.href = 'index.html';
  }
}

// Clear local session state after backend logout succeeds
function handleLogoutSuccess() {
  finishLogout();
}

// Handle failed logout response
function handleLogoutError(response) {
  // Status 401 means the session was already gone on the server, so treat as logged out
  if (response && response.status === 401) {
    finishLogout();
    return;
  }
  if (typeof logoutErrorCallback === 'function') {
    logoutErrorCallback();
  }
}

// Tell the backend to delete the active session and clear the session cookie
function logoutUser(onError) {
  logoutErrorCallback = onError || null;

  jQuery.ajax({
    url: API_URL + '/auth/logout',
    method: 'POST',
    xhrFields: { withCredentials: true },
    // Backend requires the CSRF token in this header for logout
    headers: { 'X-CSRF-Token': csrfToken || '' }
  })
    .done(handleLogoutSuccess)
    .fail(handleLogoutError);
}

// Redirect to index.html with the entered search query when pressing Enter
function handleHeaderSearchKeydown(event) {
  if (event.key !== 'Enter') {
    return;
  }
  event.preventDefault();
  const search = jQuery('#search-input').val().trim();
  window.location.href = search ? 'index.html?q=' + encodeURIComponent(search) : 'index.html';
}

// Trigger logout when clicking the Abmelden button in the header dropdown
function handleHeaderLogoutClick() {
  logoutUser();
}

// Initialize header auth check once the HTML page is ready
function initAuth() {
  // Use delegated click listener because #header-logout-btn is added dynamically
  jQuery(document).on('click', '#header-logout-btn', handleHeaderLogoutClick);

  // index.html and reading-list.html already register their own search handlers
  const path = window.location.pathname;
  const isIndexPage = path === '/' || path.endsWith('/index.html');
  const isReadingListPage = path.endsWith('/reading-list.html');
  if (!isIndexPage && !isReadingListPage) {
    jQuery('#search-input').on('keydown', handleHeaderSearchKeydown);
  }

  loadSession();
}

jQuery(document).ready(initAuth);
