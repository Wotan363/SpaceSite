// Startseite Bücher aus der API holen und als Karten anzeigen (API_URL kommt aus auth.js)

// Cover liegen auf dem Backend unter /covers und nicht unter /api
const BACKEND_ORIGIN = 'http://localhost:8000';

// 24 geht bei 4er 3er und 2er Reihen auf
const BOOKS_PER_PAGE = 24;

// Liste merken damit Blättern und Sortieren ohne neuen API Aufruf geht
let currentBooks = [];
let currentPage = 1;

// Suchbegriff aus dem Header leer heißt keine Suche aktiv
let currentSearch = '';

// Jede Anfrage bekommt eine Nummer und nur die Antwort der letzten zählt
// sonst kann eine langsame alte Antwort die Liste überschreiben
let lastRequest = 0;

// Überschrift über dem Raster mit .text() weil der Suchbegriff auch < enthalten kann
function showTitle(text) {
  jQuery('.catalog-title').text(text);
}

// Buchkarte bauen mit .text() weil manch Titel & oder < drin haben
function createBookCard(book) {
  const cover = jQuery('<img>')
    .attr('src', BACKEND_ORIGIN + book.cover_path)
    .attr('alt', 'Cover von ' + book.title)
    .attr('loading', 'lazy');

  const card = jQuery('<a class="book-card"></a>')
    .attr('href', 'book-detail.html?id=' + book.id)
    .append(jQuery('<div class="book-cover"></div>').append(cover))
    .append(jQuery('<div class="book-card-title"></div>').text(book.title))
    .append(jQuery('<div class="book-card-author"></div>').text(book.author))
    .append(jQuery('<div class="book-card-meta"></div>').text(book.genre));

  return jQuery('<div class="col-6 col-md-4 col-xl-3 mb-4"></div>').append(card);
}

// Nach Titel sortieren mit 'de' damit Umlaute richtig einsortiert werden
function sortBooks(books) {
  const direction = jQuery('#sort').val() === 'title-desc' ? -1 : 1;
  books.sort(function (a, b) {
    return direction * a.title.localeCompare(b.title, 'de');
  });
}

// Neue Liste übernehmen sortieren Zähler setzen und auf Seite 1
function renderBooks(books) {
  currentBooks = books;
  sortBooks(currentBooks);
  jQuery('#book-count').text(books.length + (books.length === 1 ? ' Buch' : ' Bücher') + ' gefunden');
  showPage(1);
}

// Nur die Bücher von der aktuellen Seite anzeigen (Seite 2 = Index 24 bis 47)
function showPage(page) {
  currentPage = page;
  const grid = jQuery('#book-grid');
  grid.empty();

  if (currentBooks.length === 0) {
    grid.append('<p class="col text-muted">Keine Bücher gefunden.</p>');
  }

  const start = (page - 1) * BOOKS_PER_PAGE;
  currentBooks.slice(start, start + BOOKS_PER_PAGE).forEach(function (book) {
    grid.append(createBookCard(book));
  });

  renderPagination();
}

// Ein Eintrag in der Seitenwahl data-page ist die Seite auf die man springt
function createPageItem(label, page, isActive, isDisabled) {
  const link = jQuery('<a class="page-link" href="#"></a>')
    .html(label)
    .attr('data-page', page);
  const item = jQuery('<li class="page-item"></li>').append(link);

  if (isActive) {
    item.addClass('active').attr('aria-current', 'page');
  }
  if (isDisabled) {
    item.addClass('disabled');
  }
  return item;
}

// Zurück + Seitenzahlen + Weiter und bei nur einer Seite gar nichts
function renderPagination() {
  const pagination = jQuery('#pagination');
  pagination.empty();

  const totalPages = Math.ceil(currentBooks.length / BOOKS_PER_PAGE);
  if (totalPages <= 1) {
    return;
  }

  const prev = createPageItem('&lsaquo;', currentPage - 1, false, currentPage === 1);
  prev.find('a').attr('aria-label', 'Zurück');
  pagination.append(prev);

  for (let page = 1; page <= totalPages; page++) {
    pagination.append(createPageItem(page, page, page === currentPage, false));
  }

  const next = createPageItem('&rsaquo;', currentPage + 1, false, currentPage === totalPages);
  next.find('a').attr('aria-label', 'Weiter');
  pagination.append(next);
}

// Meisten läuft dann das Backend nicht
function showLoadError() {
  jQuery('#book-grid').html('<p class="col text-danger">Bücher konnten nicht geladen werden.</p>');
  jQuery('#book-count').text('');
  jQuery('#pagination').empty();
}

// Alle Bücher holen und nur anzeigen wenn in der Zwischenzeit keine neueere Anfrage gestartet wurde
function loadBooks() {
  const request = ++lastRequest;
  jQuery.ajax({
    url: API_URL + '/books',
    method: 'GET',
    dataType: 'json'
  })
    .done(function (books) {
      if (request !== lastRequest) {
        return;
      }
      showTitle('Alle Bücher');
      renderBooks(books);
    })
    .fail(function () {
      if (request === lastRequest) {
        showLoadError();
      }
    });
}

// Suche über die API und danach nur die Bücher aus den angehakten Genres behalten
function searchBooks(selectedGenres) {
  const request = ++lastRequest;
  jQuery.ajax({
    // encodeURIComponent damit & oder Leerzeichen im Suchbegriff die URL nicht kaputt machen
    url: API_URL + '/books/search?q=' + encodeURIComponent(currentSearch),
    method: 'GET',
    dataType: 'json'
  })
    .done(function (books) {
      if (request !== lastRequest) {
        return;
      }
      if (selectedGenres.length > 0) {
        books = books.filter(function (book) {
          return selectedGenres.indexOf(book.genre) !== -1;
        });
      }
      showTitle('Suchergebnisse für „' + currentSearch + '“');
      renderBooks(books);
    })
    .fail(function () {
      if (request === lastRequest) {
        showLoadError();
      }
    });
}

// Enter im Suchfeld leeres Feld heißt Suche beenden und normale Ansicht
function startSearch() {
  currentSearch = jQuery('#search-input').val().trim();
  applyFilter();
}

// Checkbox pro Genre id mit Nummer weil Genres Leerzeichen und & haben
function createGenreCheckbox(genre, index) {
  const id = 'genre-' + index;
  const input = jQuery('<input type="checkbox" class="custom-control-input">')
    .attr('id', id)
    .val(genre);
  const label = jQuery('<label class="custom-control-label"></label>')
    .attr('for', id)
    .text(genre);

  return jQuery('<div class="custom-control custom-checkbox mb-2"></div>').append(input, label);
}

// Antwort kommt als [{ "genre": "Fantasy" }, ...]
function loadGenres(initialGenre) {
  jQuery.ajax({
    url: API_URL + '/books/genres',
    method: 'GET',
    dataType: 'json'
  })
    .done(function (genres) {
      const container = jQuery('#genre-filter');
      container.empty();
      let matched = false;
      genres.forEach(function (entry, index) {
        const checkboxRow = createGenreCheckbox(entry.genre, index);
        if (initialGenre && entry.genre === initialGenre) {
          checkboxRow.find('input').prop('checked', true);
          matched = true;
        }
        container.append(checkboxRow);
      });
      if (initialGenre) {
        if (matched) {
          applyFilter();
        } else {
          loadBooks();
        }
      }
    })
    .fail(function () {
      jQuery('#genre-filter').html('<p class="text-danger small mb-0">Genres konnten nicht geladen werden.</p>');
      if (initialGenre) {
        loadBooks();
      }
    });
}

// API kann nur ein Genre pro Aufruf deshalb eine Anfrage pro  Haken und dann zusammenfügen
function applyFilter() {
  const selectedGenres = jQuery('#genre-filter input:checked').map(function () {
    return jQuery(this).val();
  }).get();

  // Mit Suchbegriff kommen die Bücher aus der Suche und die Genres werden im Browser gefiltert
  if (currentSearch) {
    searchBooks(selectedGenres);
    return;
  }

  if (selectedGenres.length === 0) {
    loadBooks();
    return;
  }

  const request = ++lastRequest;
  let foundBooks = [];
  const requests = selectedGenres.map(function (genre) {
    // encodeURIComponent wegen dem & in "Computer Science & Technology"
    return jQuery.ajax({
      url: API_URL + '/books?genre=' + encodeURIComponent(genre),
      method: 'GET',
      dataType: 'json'
    }).done(function (books) {
      foundBooks = foundBooks.concat(books);
    });
  });

  // when wartet auf alle Anfragen und apply weil when die einzeln will und nicht als Array
  jQuery.when.apply(jQuery, requests)
    .done(function () {
      if (request !== lastRequest) {
        return;
      }
      showTitle('Gefilterte Bücher');
      renderBooks(foundBooks);
    })
    .fail(function () {
      if (request === lastRequest) {
        showLoadError();
      }
    });
}

// Haken raus Sortierung zurück auf A-Z und wieder alle Bücher
function resetFilter() {
  jQuery('#genre-filter input').prop('checked', false);
  jQuery('#sort').val('title-asc');
  // Suche auch beenden
  currentSearch = '';
  jQuery('#search-input').val('');
  loadBooks();
}

// Läuft erst wenn das HTML fertig geladen ist dann Genres und Bücher holen und die Klicks verbinden
jQuery(function () {
  // Von der Leseliste kommt die Suche als index.html?q=..., von der Detailseite das Genre als index.html?genre=...
  const params = new URLSearchParams(window.location.search);
  const searchFromUrl = params.get('q');
  const genreFromUrl = params.get('genre');
  const trimmedGenre = genreFromUrl ? genreFromUrl.trim() : '';

  loadGenres(trimmedGenre);

  if (searchFromUrl && searchFromUrl.trim()) {
    jQuery('#search-input').val(searchFromUrl.trim());
    startSearch();
    // ?q= aus der Adresse nehmen sonst kommt die Suche nach Zurücksetzen und F5 wieder
    window.history.replaceState(null, '', 'index.html');
  } else if (trimmedGenre) {
    // ?genre= ebenfalls aus der Adresse nehmen; applyFilter läuft sobald die Genres geladen sind
    window.history.replaceState(null, '', 'index.html');
  } else {
    loadBooks();
  }

  // Suche startet mit Enter weil das Feld keinen eigenen Button hat
  jQuery('#search-input').on('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      startSearch();
    }
  });

  // Filter anwenden holt die Bücher zu den angehakten Genres
  jQuery('#filter-apply').on('click', applyFilter);

  // preventDefault weil der Link sonst zu # springt und die Seite nach oben scrollt
  jQuery('#filter-reset').on('click', function (event) {
    event.preventDefault();
    resetFilter();
  });

  // Beim Sortieren  reicht es die Liste neu zu sortieren
  jQuery('#sort').on('change', function () {
    renderBooks(currentBooks);
  });

  // Ein Handler für alle Seitenzahlen auch für die die erst später dazukommen
  jQuery('#pagination').on('click', '.page-link', function (event) {
    event.preventDefault();
    const item = jQuery(this).parent();
    if (item.hasClass('disabled') || item.hasClass('active')) {
      return;
    }
    showPage(Number(jQuery(this).attr('data-page')));

    // Nach oben springen sonst bleibt man unten bei den Seitenzahlen
    jQuery('html, body').scrollTop(jQuery('.catalog-title').offset().top - 20);
  });
});
