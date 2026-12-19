const BACKEND_ORIGIN = 'http://localhost:8000';

const CHECK_ICON =
  '<svg class="mr-2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<polyline points="20 6 9 17 4 12"></polyline>' +
  '</svg>';

let currentBookId = null;
let isInReadingList = false;
let isUpdatingReadingList = false;
let currentReviews = [];
let reviewFormPrefilled = false;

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
  loadReviews();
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

// Show an error alert inside the review form card
function showReviewError(message) {
  jQuery('#review-success').text('').addClass('d-none');
  jQuery('#review-error').text(message).removeClass('d-none');
}

// Show a confirmation alert inside the review form card
function showReviewSuccess(message) {
  jQuery('#review-error').text('').addClass('d-none');
  jQuery('#review-success').text(message).removeClass('d-none');
}

// Hide both review form alert boxes
function clearReviewAlerts() {
  jQuery('#review-error').text('').addClass('d-none');
  jQuery('#review-success').text('').addClass('d-none');
}

// Build a 5-character star string for a rating between 1 and 5
function formatStars(rating) {
  let stars = '';
  for (let i = 1; i <= 5; i++) {
    stars += i <= rating ? '★' : '☆';
  }
  return stars;
}

// Find the signed-in user's own review inside the loaded reviews array
function findMyReview(reviews) {
  if (!currentUser) {
    return null;
  }
  for (let i = 0; i < reviews.length; i++) {
    if (reviews[i].username === currentUser.username) {
      return reviews[i];
    }
  }
  return null;
}

// Pre-fill the review form when the signed-in user already reviewed this book
function syncReviewForm() {
  const myReview = findMyReview(currentReviews);

  if (myReview) {
    jQuery('#review-form-title').text('Deine Bewertung bearbeiten');
    jQuery('#review-submit-btn').text('Bewertung aktualisieren');
    if (!reviewFormPrefilled) {
      jQuery('#review-rating').val(String(myReview.rating));
      jQuery('#review-text').val(myReview.comment || '');
      reviewFormPrefilled = true;
    }
    return;
  }

  jQuery('#review-form-title').text('Deine Bewertung schreiben');
  jQuery('#review-submit-btn').text('Bewertung absenden');
}

// Show either the review form (logged in) or the login prompt (guest)
function updateReviewAccess(user) {
  if (user) {
    jQuery('#review-login-prompt').addClass('d-none');
    jQuery('#review-form-card').removeClass('d-none');
    syncReviewForm();
    return;
  }

  reviewFormPrefilled = false;
  clearReviewAlerts();
  jQuery('#review-form-card').addClass('d-none');
  jQuery('#review-login-prompt').removeClass('d-none');
}

// Render average rating, star distribution bars, and the list of reviews
function renderReviews(reviews) {
  currentReviews = reviews;
  const total = reviews.length;
  const counts = [0, 0, 0, 0, 0, 0];
  let sum = 0;

  for (let i = 0; i < total; i++) {
    const rating = reviews[i].rating;
    if (rating >= 1 && rating <= 5) {
      counts[rating]++;
      sum += rating;
    }
  }

  if (total === 0) {
    jQuery('#book-rating-score').text('').addClass('d-none');
    jQuery('#book-rating-count').text('Noch keine Bewertungen');
    jQuery('#reviews-average').text('–');
    jQuery('#reviews-total-label').text('Noch keine Bewertungen');
  } else {
    const averageText = (sum / total).toFixed(1).replace('.', ',');
    const reviewLabel = total === 1 ? '1 Bewertung' : total + ' Bewertungen';

    jQuery('#book-rating-score').text('★ ' + averageText).removeClass('d-none');
    jQuery('#book-rating-count').text('Durchschnitt aus ' + reviewLabel);
    jQuery('#reviews-average').text(averageText);
    jQuery('#reviews-total-label').text('von 5 Sternen (' + reviewLabel + ')');
  }

  // Update each star bar and count using HTML5 <progress> value (0–100)
  for (let star = 1; star <= 5; star++) {
    const percent = total > 0 ? Math.round((counts[star] / total) * 100) : 0;
    jQuery('#rating-bar-' + star).val(percent);
    jQuery('#rating-count-' + star).text(counts[star]);
  }

  // Rebuild the reviews list using .text() so user input cannot be interpreted as HTML
  const list = jQuery('#reviews-list');
  list.empty();

  if (total === 0) {
    list.append(jQuery('<p class="text-muted mb-0"></p>').text('Noch keine Bewertungen für dieses Buch vorhanden.'));
  } else {
    for (let i = 0; i < total; i++) {
      const review = reviews[i];
      const item = jQuery('<div class="review-item"></div>');
      const header = jQuery('<div class="d-flex justify-content-between align-items-center mb-1"></div>')
        .append(jQuery('<strong class="text-dark"></strong>').text(review.username));
      const stars = jQuery('<div class="text-dark mb-2"></div>').text(formatStars(review.rating));

      item.append(header, stars);
      if (review.comment) {
        item.append(jQuery('<p class="text-muted mb-0 review-comment"></p>').text(review.comment));
      }
      list.append(item);
    }
  }

  syncReviewForm();
}

// Handle successful GET /api/books/:id/reviews response
function handleReviewsSuccess(reviews) {
  renderReviews(reviews);
}

// Handle failed GET /api/books/:id/reviews response
function handleReviewsError() {
  jQuery('#reviews-list').html('<p class="text-danger mb-0">Bewertungen konnten nicht geladen werden.</p>');
}

// Fetch all public reviews for the current book
function loadReviews() {
  if (!currentBookId) {
    return;
  }

  jQuery.ajax({
    url: API_URL + '/books/' + currentBookId + '/reviews',
    method: 'GET',
    dataType: 'json'
  })
    .done(handleReviewsSuccess)
    .fail(handleReviewsError);
}

// Handle successful PUT /api/books/:id/reviews response
function handleSaveReviewSuccess() {
  jQuery('#review-submit-btn').prop('disabled', false);
  reviewFormPrefilled = true;
  showReviewSuccess('Deine Bewertung wurde gespeichert.');
  loadReviews();
}

// Handle failed PUT /api/books/:id/reviews response
function handleSaveReviewError(response) {
  jQuery('#review-submit-btn').prop('disabled', false);

  if (response && response.status === 401) {
    window.location.href = 'login-register.html';
    return;
  }
  if (response && response.status === 400) {
    showReviewError('Bitte wähle 1 bis 5 Sterne und maximal 2000 Zeichen für die Rezension.');
    return;
  }
  showReviewError('Die Bewertung konnte nicht gespeichert werden. Bitte versuche es erneut.');
}

// Submit or update the signed-in user's review for the current book
function handleReviewSubmit(event) {
  event.preventDefault();
  clearReviewAlerts();

  if (!currentUser) {
    window.location.href = 'login-register.html';
    return;
  }

  const rating = Number(jQuery('#review-rating').val());
  const commentText = jQuery('#review-text').val().trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    showReviewError('Bitte wähle eine Bewertung zwischen 1 und 5 Sternen.');
    return;
  }
  if (commentText.length > 2000) {
    showReviewError('Die Rezension darf höchstens 2000 Zeichen lang sein.');
    return;
  }

  jQuery('#review-submit-btn').prop('disabled', true);

  jQuery.ajax({
    url: API_URL + '/books/' + currentBookId + '/reviews',
    method: 'PUT',
    contentType: 'application/json',
    dataType: 'json',
    xhrFields: { withCredentials: true },
    headers: { 'X-CSRF-Token': csrfToken || '' },
    data: JSON.stringify({
      rating: rating,
      comment: commentText.length > 0 ? commentText : null
    })
  })
    .done(handleSaveReviewSuccess)
    .fail(handleSaveReviewError);
}

// React when auth.js finishes checking the session or logs the user out
function handleAuthChanged(user) {
  updateReviewAccess(user);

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
  jQuery('#review-form').on('submit', handleReviewSubmit);
  loadBook();
}

jQuery(document).ready(initBookDetailPage);
