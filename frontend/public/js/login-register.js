const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;

let activeErrorSelector = '';
let activeSubmitButton = null;
let activeIsRegister = false;

// Display a validation or server error inside a alert box
function showError(selector, message) {
  jQuery(selector).text(message).removeClass('d-none');
}

// Clear and hide a alert box
function clearError(selector) {
  jQuery(selector).text('').addClass('d-none');
}

// Hide the login/register forms when a user is already signed in
function updateLoginPageView(user) {
  if (user) {
    const initial = user.username.trim().charAt(0).toUpperCase() || '?';
    jQuery('#logged-in-avatar').text(initial);
    jQuery('#logged-in-username').text(user.username);

    jQuery('#auth-forms-row').addClass('d-none');
    jQuery('#auth-guest-subtitle').addClass('d-none');
    jQuery('#auth-logged-in-section').removeClass('d-none');
    return;
  }

  jQuery('#auth-logged-in-section').addClass('d-none');
  jQuery('#auth-forms-row').removeClass('d-none');
  jQuery('#auth-guest-subtitle').removeClass('d-none');
}

// Convert HTTP status codes from the backend into clear German messages
function getErrorMessage(response, isRegister) {
  // Status 0 means the request could not reach the backend server
  if (!response || response.status === 0) {
    return 'Der Server ist nicht erreichbar. Bitte prüfe, ob das Backend auf Port 8000 läuft.';
  }
  if (!isRegister && response.status === 401) {
    return 'Benutzername oder Passwort ist ungültig.';
  }
  if (isRegister && response.status === 409) {
    return 'Dieser Benutzername ist bereits vergeben.';
  }
  if (response.status === 400) {
    return isRegister
      ? 'Benutzername (3–32 Zeichen: Buchstaben, Ziffern, . _ -) oder Passwort (8–128 Zeichen) ist ungültig.'
      : 'Bitte gib einen gültigen Benutzernamen und ein Passwort ein.';
  }
  return 'Ein Fehler ist aufgetreten. Bitte versuche es erneut.';
}

// Redirect to the main page once login or registration succeeds
function handleAuthSuccess() {
  window.location.href = 'index.html';
}

// Show the server error and re-enable the submit button if login or registration fails
function handleAuthError(response) {
  showError(activeErrorSelector, getErrorMessage(response, activeIsRegister));
  if (activeSubmitButton) {
    activeSubmitButton.prop('disabled', false);
  }
}

// Send login or registration JSON data to the backend
function sendAuthRequest(endpoint, username, password, errorSelector, submitButton, isRegister) {
  activeErrorSelector = errorSelector;
  activeSubmitButton = submitButton;
  activeIsRegister = isRegister;

  submitButton.prop('disabled', true);

  jQuery.ajax({
    url: API_URL + endpoint,
    method: 'POST',
    contentType: 'application/json',
    dataType: 'json',
    // Allow the browser to store the HttpOnly session cookie from port 8000
    xhrFields: { withCredentials: true },
    data: JSON.stringify({
      username: username,
      password: password
    })
  })
    .done(handleAuthSuccess)
    .fail(handleAuthError);
}

// Handle login form submission
function handleLoginSubmit(event) {
  // Stop the browser from reloading the page on form submit
  event.preventDefault();
  clearError('#login-error');

  const username = jQuery('#login-username').val().trim();
  const password = jQuery('#login-password').val();

  if (!username || !password) {
    showError('#login-error', 'Bitte fülle Benutzername und Passwort aus.');
    return;
  }

  const submitButton = jQuery(this).find('button[type="submit"]');
  sendAuthRequest('/auth/login', username, password, '#login-error', submitButton, false);
}

// Handle registration form submission
function handleRegisterSubmit(event) {
  event.preventDefault();
  clearError('#register-error');

  const username = jQuery('#register-username').val().trim();
  const password = jQuery('#register-password').val();

  // Username restriction
  if (!USERNAME_PATTERN.test(username)) {
    showError('#register-error', 'Der Benutzername muss 3–32 Zeichen lang sein (Buchstaben, Ziffern, Punkt, Unterstrich oder Bindestrich).');
    return;
  }

  // Password restriction
  if (password.length < 8 || password.length > 128) {
    showError('#register-error', 'Das Passwort muss zwischen 8 und 128 Zeichen lang sein.');
    return;
  }

  const submitButton = jQuery(this).find('button[type="submit"]');
  sendAuthRequest('/auth/register', username, password, '#register-error', submitButton, true);
}

// Show an error message if logging out from the logged-in card fails
function handlePageLogoutError() {
  showError('#logged-in-logout-error', 'Abmelden fehlgeschlagen. Bitte versuche es erneut.');
}

// Trigger logout when clicking the Abmelden button on the logged-in card
function handlePageLogoutClick() {
  clearError('#logged-in-logout-error');
  logoutUser(handlePageLogoutError);
}

// Let auth.js call updateLoginPageView whenever the session status changes
window.onAuthChanged = updateLoginPageView;

// Attach form and button handlers once the HTML document is ready
function initLoginRegisterPage() {
  jQuery('#login-form').on('submit', handleLoginSubmit);
  jQuery('#register-form').on('submit', handleRegisterSubmit);
  jQuery('#page-logout-btn').on('click', handlePageLogoutClick);
}

jQuery(document).ready(initLoginRegisterPage);
