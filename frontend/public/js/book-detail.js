const BACKEND_ORIGIN = 'http://localhost:8000';

const CHECK_ICON =
  '<svg class="mr-2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<polyline points="20 6 9 17 4 12"></polyline>' +
  '</svg>';

let currentBookId = null;
let isInReadingList = false;
let isUpdatingReadingList = false;

// Read and validate the book ID from the URL query parameter (?id=...)
function parseBookIdFromUrl() {
  const idParam = new URLSearchParams(window.location.search).get('id');
  const id = Number(idParam);
  if (!idParam || !Number.isSafeInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

// Show the error card and hide the book detail content
function showBookError(message) {
  jQuery('#book-loading').addClass('d-none');
  jQuery('#book-content').addClass('d-none');
  jQuery('#book-error-message').text(message);
  jQuery('#book-error-section').removeClass('d-none');
}

// Show an error alert beneath the reading list button
function showReadingListError(message) {
  jQuery('#reading-list-error').text(message).removeClass('d-none');
}

// Clear and hide the reading list error alert
function clearReadingListError() {
  jQuery('#reading-list-error').text('').addClass('d-none');
}

// Fill the page title, breadcrumb, cover image, and metadata grid from the API response
function renderBookDetails(book) {
  document.title = 'LeseForum - ' + book.title;

  // Update breadcrumb links and active book title
  if (book.genre) {
    jQuery('#breadcrumb-genre-link')
      .attr('href', 'index.html?genre=' + encodeURIComponent(book.genre))
      .text(book.genre);
    jQuery('#breadcrumb-genre-item').removeClass('d-none');
  } else {
    jQuery('#breadcrumb-genre-item').addClass('d-none');
  }
  jQuery('#breadcrumb-title').text(book.title);

  // Show the real cover image when available, otherwise use the fallback placeholder
  if (book.cover_path) {
    jQuery('#book-cover-img')
      .attr('src', BACKEND_ORIGIN + book.cover_path)
      .attr('alt', 'Cover von ' + book.title)
      .removeClass('d-none');
    jQuery('#book-cover-fallback').addClass('d-none');
  } else {
    jQuery('#book-cover-fallback-title').text(book.title);
    jQuery('#book-cover-fallback-author').text(book.author);
    jQuery('#book-cover-fallback').removeClass('d-none');
    jQuery('#book-cover-img').addClass('d-none');
  }

  // Fill title, author, and real metadata fields with .text()
  jQuery('#book-title').text(book.title);
  jQuery('#book-author').text('von ' + book.author);
  jQuery('#book-meta-genre').text(book.genre || 'Keine Angabe');
  jQuery('#book-meta-author').text(book.author);
  jQuery('#book-meta-isbn').text(book.isbn || 'Keine Angabe');
  jQuery('#book-meta-series').text(book.series || 'Einzelband');

  jQuery('#book-loading').addClass('d-none');
  jQuery('#book-content').removeClass('d-none');
}

// Handle successful GET /api/books/:id response
function handleBookSuccess(book) {
  renderBookDetails(book);
}

// Handle failed GET /api/books/:id response
function handleBookError(response) {
  if (!response || response.status === 0) {
    showBookError('Der Server ist nicht erreichbar. Bitte prüfe, ob das Backend auf Port 8000 läuft.');
    return;
  }
  if (response.status === 404) {
    showBookError('Dieses Buch wurde nicht gefunden.');
    return;
  }
  showBookError('Das Buch konnte nicht geladen werden.');
}

// Fetch the selected book details from the backend
function loadBook() {
  jQuery.ajax({
    url: API_URL + '/books/' + currentBookId,
    method: 'GET',
    dataType: 'json'
  })
    .done(handleBookSuccess)
    .fail(handleBookError);
}

// Update the reading list button appearance and label to match the current state
function updateReadingListButton() {
  const button = jQuery('#btn-add-reading-list');

  if (isInReadingList) {
    button
      .removeClass('btn-add-reading-list')
      .addClass('btn-in-reading-list')
      .html(CHECK_ICON + 'Bereits in Leseliste');
    return;
  }

  button
    .removeClass('btn-in-reading-list')
    .addClass('btn-add-reading-list')
    .html(BOOKMARK_ICON + 'Zur Leseliste hinzufügen');
}

// Check if the current book appears in the signed-in user's reading list
function handleReadingListStatusSuccess(books) {
  isInReadingList = false;
  for (let i = 0; i < books.length; i++) {
    if (books[i].id === currentBookId) {
      isInReadingList = true;
      break;
    }
  }
  updateReadingListButton();
}

// Reset reading list button state if checking the list fails
function handleReadingListStatusError() {
  isInReadingList = false;
  updateReadingListButton();
}

// Load the signed-in user's reading list to know whether this book is already saved
function loadReadingListStatus() {
  if (!currentBookId || !currentUser) {
    isInReadingList = false;
    updateReadingListButton();
    return;
  }

  jQuery.ajax({
    url: API_URL + '/users/me/books',
    method: 'GET',
    dataType: 'json',
    xhrFields: { withCredentials: true }
  })
    .done(handleReadingListStatusSuccess)
    .fail(handleReadingListStatusError);
}

// Update button after successfully adding the book to the reading list
function handleAddToListSuccess() {
  isInReadingList = true;
  isUpdatingReadingList = false;
  jQuery('#btn-add-reading-list').prop('disabled', false);
  updateReadingListButton();
}

// Update button after successfully removing the book from the reading list
function handleRemoveFromListSuccess() {
  isInReadingList = false;
  isUpdatingReadingList = false;
  jQuery('#btn-add-reading-list').prop('disabled', false);
  updateReadingListButton();
}

// Handle errors when adding or removing the book on the reading list
function handleReadingListActionError(response) {
  isUpdatingReadingList = false;
  jQuery('#btn-add-reading-list').prop('disabled', false);

  // Redirect to login if the session expired on the backend
  if (response && response.status === 401) {
    window.location.href = 'login-register.html';
    return;
  }

  showReadingListError('Die Leseliste konnte nicht aktualisiert werden. Bitte versuche es erneut.');
}

// Add or remove the current book from the user's reading list
function handleReadingListButtonClick() {
  if (!currentUser) {
    window.location.href = 'login-register.html';
    return;
  }

  if (!currentBookId || isUpdatingReadingList) {
    return;
  }

  clearReadingListError();
  isUpdatingReadingList = true;
  jQuery('#btn-add-reading-list').prop('disabled', true);

  if (isInReadingList) {
    jQuery.ajax({
      url: API_URL + '/users/me/books/' + currentBookId,
      method: 'DELETE',
      xhrFields: { withCredentials: true },
      headers: { 'X-CSRF-Token': csrfToken || '' }
    })
      .done(handleRemoveFromListSuccess)
      .fail(handleReadingListActionError);
    return;
  }

  jQuery.ajax({
    url: API_URL + '/users/me/books/' + currentBookId,
    method: 'PUT',
    contentType: 'application/json',
    dataType: 'json',
    xhrFields: { withCredentials: true },
    headers: { 'X-CSRF-Token': csrfToken || '' },
    data: JSON.stringify({ is_read: false })
  })
    .done(handleAddToListSuccess)
    .fail(handleReadingListActionError);
}

// React when auth.js finishes checking the session or logs the user out
function handleAuthChanged(user) {
  if (user) {
    loadReadingListStatus();
    return;
  }

  isInReadingList = false;
  clearReadingListError();
  updateReadingListButton();
}

// Register auth callback before auth.js finishes loading the session
window.onAuthChanged = handleAuthChanged;

// Initialize the book detail page once the HTML document is ready
function initBookDetailPage() {
  currentBookId = parseBookIdFromUrl();
  if (!currentBookId) {
    showBookError('Ungültige oder fehlende Buch-ID.');
    return;
  }

  jQuery('#btn-add-reading-list').on('click', handleReadingListButtonClick);
  loadBook();
}

jQuery(document).ready(initBookDetailPage);
