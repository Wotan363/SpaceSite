// Leseliste vom eingeloggten Nutzer aus der API holen und verwalten (API_URL, currentUser und csrfToken kommen aus auth.js)

// Cover liegen auf dem Backend unter /covers und nicht unter /api
const BACKEND_ORIGIN = 'http://localhost:8000';

// Liste merken damit die Reiter ohne neuen API Aufruf filtern können
let myBooks = [];
let currentFilter = 'all';
let listLoaded = false;

// Texte wenn ein Reiter leer ist
const EMPTY_FILTER_TEXT = {
  unread: 'Keine ungelesenen Bücher.',
  read: 'Keine gelesenen Bücher.'
};

// Ohne Login gibt es keine Leseliste also ab zur Anmeldung
function goToLogin() {
  window.location.href = 'login-register.html';
}

// auth.js ruft das auf sobald klar ist ob jemand eingeloggt ist
window.onAuthChanged = function (user) {
  if (!user) {
    goToLogin();
    return;
  }
  // Nur einmal laden auch wenn auth.js das nochmal aufruft
  if (!listLoaded) {
    listLoaded = true;
    loadMyBooks();
  }
};

// Bei Fehlern rote Meldung über der Liste
function showMessage(text) {
  const box = jQuery('<div class="alert alert-danger" role="alert"></div>').text(text);
  jQuery('#list-message').empty().append(box);
}

// Alte Meldung weg bevor etwas Neues gespeichert wird
function clearMessage() {
  jQuery('#list-message').empty();
}

// Status 401 heißt Session ist abgelaufen dann neu anmelden
function handleActionError(response, text) {
  if (response && response.status === 401) {
    goToLogin();
    return;
  }
  showMessage(text);
}

// Bücher in der Liste über die id finden
function findBook(bookId) {
  for (let i = 0; i < myBooks.length; i++) {
    if (myBooks[i].id === bookId) {
      return myBooks[i];
    }
  }
  return null;
}

// Text unter dem Titel nur bei gelesenen Büchern zeigt er die eigene Bewertung
function getRatingText(book) {
  if (!book.is_read) {
    return '';
  }
  if (book.my_rating) {
    return 'Meine Bewertung: ★ ' + book.my_rating;
  }
  return 'Noch nicht bewertet';
}

// Eine Zeile pro Buch wie im Prototyp und alles mit .text() wegen & und < in Titeln
function createReadingItem(book) {
  const cover = jQuery('<img>')
    .attr('src', BACKEND_ORIGIN + book.cover_path)
    .attr('alt', 'Cover von ' + book.title)
    .attr('loading', 'lazy');

  const titleLink = jQuery('<a></a>')
    .attr('href', 'book-detail.html?id=' + book.id)
    .text(book.title);

  const badge = jQuery('<span class="status-badge"></span>');
  if (book.is_read) {
    badge.addClass('status-read').text('Gelesen');
  } else {
    badge.addClass('status-unread').text('Ungelesen');
  }

  const info = jQuery('<div class="flex-grow-1"></div>')
    .append(jQuery('<h2 class="reading-item-title"></h2>').append(titleLink))
    .append(jQuery('<div class="reading-item-author"></div>').text(book.author))
    .append(jQuery('<div class="mt-1"></div>')
      .append(badge)
      .append(jQuery('<span class="reading-item-info"></span>').text(getRatingText(book))));

  // Wert 0 und 1 wie is_read in der DB
  const select = jQuery('<select class="custom-select custom-select-sm mr-2" aria-label="Status ändern"></select>')
    .append('<option selected disabled>Status ändern</option>')
    .append('<option value="0">Ungelesen</option>')
    .append('<option value="1">Gelesen</option>');

  const actions = jQuery('<div class="reading-item-actions d-flex align-items-center"></div>')
    .append(select)
    .append('<button type="button" class="btn btn-remove">Entfernen</button>');

  return jQuery('<article class="reading-item"></article>')
    .attr('data-book-id', book.id)
    .append(jQuery('<div class="mini-cover"></div>').append(cover))
    .append(info)
    .append(actions);
}

// Zahlen in den Reitern und welcher gerade aktiv ist
function updateTabs() {
  let readCount = 0;
  myBooks.forEach(function (book) {
    if (book.is_read) {
      readCount++;
    }
  });

  jQuery('[data-filter="all"]').text('Alle (' + myBooks.length + ')');
  jQuery('[data-filter="unread"]').text('Ungelesen (' + (myBooks.length - readCount) + ')');
  jQuery('[data-filter="read"]').text('Gelesen (' + readCount + ')');

  jQuery('[data-filter]').removeClass('active').removeAttr('aria-current');
  jQuery('[data-filter="' + currentFilter + '"]').addClass('active').attr('aria-current', 'page');
}

// Ganze Liste neu bauen nach dem aktiven Reiter gefiltert
function renderList() {
  updateTabs();
  const list = jQuery('#reading-list');
  list.empty();

  // Ganz leer dann Hinweis mit Link zum Katalog
  if (myBooks.length === 0) {
    const empty = jQuery('<div class="reading-list-empty"></div>')
      .append('<p class="mb-2">Noch keine Bücher auf deiner Leseliste.</p>')
      .append('<a href="index.html">Zum Katalog</a>');
    list.append(empty);
    return;
  }

  const visibleBooks = myBooks.filter(function (book) {
    if (currentFilter === 'read') {
      return book.is_read;
    }
    if (currentFilter === 'unread') {
      return !book.is_read;
    }
    return true;
  });

  if (visibleBooks.length === 0) {
    list.append(jQuery('<div class="reading-list-empty"></div>').text(EMPTY_FILTER_TEXT[currentFilter]));
    return;
  }

  visibleBooks.forEach(function (book) {
    list.append(createReadingItem(book));
  });
}

// Antwort kommt als Bücher mit is_read 0 oder 1 die Liste ist im Backend schon nach Titel sortiert
function loadMyBooks() {
  jQuery.ajax({
    url: API_URL + '/users/me/books',
    method: 'GET',
    dataType: 'json',
    // Ohne Cookie weiß das Backend nicht wessen Liste es ist
    xhrFields: { withCredentials: true }
  })
    .done(function (books) {
      myBooks = books;
      renderList();
      loadMyRatings();
    })
    .fail(function (response) {
      jQuery('#reading-list').empty();
      handleActionError(response, 'Leseliste konnte nicht geladen werden.');
    });
}

// Eigene Bewertung gibt es nicht direkt also alle Bewertungen vom Buch holen und den eigenen Namen suchen
function loadMyRating(book) {
  jQuery.ajax({
    url: API_URL + '/books/' + book.id + '/reviews',
    method: 'GET',
    dataType: 'json'
  })
    .done(function (reviews) {
      reviews.forEach(function (review) {
        if (currentUser && review.username === currentUser.username) {
          book.my_rating = review.rating;
        }
      });
      // Nur den Text in der einen Zeile tauschen statt die ganze Liste neu zu bauen
      jQuery('.reading-item[data-book-id="' + book.id + '"] .reading-item-info').text(getRatingText(book));
    });
}

// Nur für gelesene Bücher weil nur die bewertet werden
function loadMyRatings() {
  myBooks.forEach(function (book) {
    if (book.is_read) {
      loadMyRating(book);
    }
  });
}

// Neuen Status speichern das Backend will true oder false und den CSRF Token im Header
function changeStatus(item, book, isRead) {
  item.find('select, button').prop('disabled', true);
  clearMessage();

  jQuery.ajax({
    url: API_URL + '/users/me/books/' + book.id,
    method: 'PUT',
    contentType: 'application/json',
    data: JSON.stringify({ is_read: isRead }),
    xhrFields: { withCredentials: true },
    headers: { 'X-CSRF-Token': csrfToken || '' }
  })
    .done(function () {
      book.is_read = isRead ? 1 : 0;
      renderList();
      if (isRead) {
        loadMyRating(book);
      }
    })
    .fail(function (response) {
      item.find('select, button').prop('disabled', false);
      item.find('select').prop('selectedIndex', 0);
      handleActionError(response, 'Status konnte nicht geändert werden.');
    });
}

// Buch von der Liste löschen Antwort ist leer (204)
function removeBook(item, book) {
  item.find('select, button').prop('disabled', true);
  clearMessage();

  jQuery.ajax({
    url: API_URL + '/users/me/books/' + book.id,
    method: 'DELETE',
    xhrFields: { withCredentials: true },
    headers: { 'X-CSRF-Token': csrfToken || '' }
  })
    .done(function () {
      myBooks = myBooks.filter(function (entry) {
        return entry.id !== book.id;
      });
      renderList();
    })
    .fail(function (response) {
      item.find('select, button').prop('disabled', false);
      handleActionError(response, 'Buch konnte nicht entfernt werden.');
    });
}

// Klicks verbinden sobald das HTML da ist die Liste selbst lädt erst wenn auth.js den Login geprüft hat
jQuery(function () {
  // Gesucht wird auf der Startseite also mit dem Suchbegriff dorthin
  jQuery('#search-input').on('keydown', function (event) {
    if (event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    const search = jQuery(this).val().trim();
    window.location.href = search ? 'index.html?q=' + encodeURIComponent(search) : 'index.html';
  });

  // Ein Handler für alle Reiter preventDefault damit die Seite nicht nach oben springt
  jQuery('[data-filter]').on('click', function (event) {
    event.preventDefault();
    currentFilter = jQuery(this).attr('data-filter');
    renderList();
  });

  // Zeilen kommen erst später dazu deshalb Event Delegation am Container
  jQuery('#reading-list').on('change', 'select', function () {
    const item = jQuery(this).closest('.reading-item');
    const book = findBook(Number(item.attr('data-book-id')));
    const isRead = jQuery(this).val() === '1';

    // Gleicher Status wie vorher dann muss nichts gespeichert werden
    if (!book || Boolean(book.is_read) === isRead) {
      jQuery(this).prop('selectedIndex', 0);
      return;
    }
    changeStatus(item, book, isRead);
  });

  // Entfernen auch über den Container weil die Buttons erst mit der Liste entstehen
  jQuery('#reading-list').on('click', '.btn-remove', function () {
    const item = jQuery(this).closest('.reading-item');
    const book = findBook(Number(item.attr('data-book-id')));
    if (book) {
      removeBook(item, book);
    }
  });
});
