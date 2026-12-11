
/* ==========================================
   WHO OWNS THE PAST?
   WORLD MAP V2 — MUSEUM NOIR

   Interactive Institution Explorer
   Country + Approximate Institution Locations
   Museum Noir KPI Panel
========================================== */

(() => {
  'use strict';

  // ========================================
  // 01. ELEMENTS & DATA
  // ========================================

  const root = document.getElementById('benin-map-app');

  if (!root) return;

  const institutions = window.BENIN_INSTITUTIONS || [];
  const centres = window.BENIN_COUNTRY_CENTRES || {};
  const locations = window.BENIN_INSTITUTION_LOCATIONS || {};

  const mapEl = root.querySelector('#benin-world-map');
  const info = root.querySelector('#benin-map-details');
  const search = root.querySelector('#benin-institution-search');
  const countrySelect = root.querySelector('#benin-country-select');
  const categorySelect = root.querySelector('#benin-category-select');
  const resultCount = root.querySelector('#benin-results-count');
  const legend = root.querySelector('#benin-map-legend');
  const categoryButtons = [
    ...root.querySelectorAll('[data-benin-mode]')
  ];
  const reset = root.querySelector('#benin-reset');

  if (
    !mapEl ||
    !info ||
    !search ||
    !countrySelect ||
    !reset
  ) return;


  // ========================================
  // 02. SETTINGS
  // ========================================

  
/* Map colors for each data category */

const COLOR = {
  holding: '#D8AB65',
  restituting: '#7BAF9B',
  archival: '#A99BC8'
};


  const TITLE = {
    holding: 'Holding Objects',
    restituting: 'Restitution-related',
    archival: 'Archival Records'
  };

  let category = 'holding';
  let view = 'institutions';
  let country = 'all';
  let query = '';
  let selectedGroup = null;

  let map = null;
  let layers = null;
  let markerCluster = null;


  // ========================================
  // 03. HELPERS
  // ========================================

  const escapeHTML = value =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const fmt = value =>
    Number(value || 0).toLocaleString('en-US');

  const hasCategory = institution =>
    Boolean(institution[category]);

  const knownCountries = [
    ...new Set(institutions.map(x => x.country))
  ]
    .filter(x => centres[x])
    .sort((a, b) => a.localeCompare(b));


  // ========================================
  // 04. MAP VIEW SWITCH
  // ========================================

  const modeBar = document.createElement('div');

  modeBar.className = 'benin-view-switch';

  modeBar.setAttribute(
    'role',
    'group'
  );

  modeBar.setAttribute(
    'aria-label',
    'Map location resolution'
  );

  modeBar.innerHTML = `
    <span class="benin-switch-caption">
      MAP VIEW
    </span>

    <button
      type="button"
      data-benin-view="institutions"
      aria-pressed="true">
      INSTITUTIONS
    </button>

    <button
      type="button"
      data-benin-view="countries"
      aria-pressed="false">
      COUNTRIES
    </button>

    <span class="benin-switch-hint">
      Approximate city positions
      · country fallback when unknown
    </span>
  `;

  root.querySelector('.benin-map-controls')
    ?.insertAdjacentElement(
      'beforebegin',
      modeBar
    );

  const viewButtons = [
    ...modeBar.querySelectorAll('[data-benin-view]')
  ];


  // ========================================
  // 05. LOCATION ACCURACY LEGEND
  // ========================================

  const accuracyBar = document.createElement('div');

  accuracyBar.className = 'benin-accuracy-legend';

  accuracyBar.innerHTML = `
    <span>
      <i class="benin-legend-city"></i>
      Approximate city centre
    </span>

    <span>
      <i class="benin-legend-country"></i>
      Country-level estimate
    </span>

    <span>
      Pin positions are not museum street addresses.
    </span>
  `;

  root.querySelector('.benin-map-caption')
    ?.insertAdjacentElement(
      'afterend',
      accuracyBar
    );


  // ========================================
  // 06. COUNTRY DROPDOWN
  // ========================================

  knownCountries.forEach(name => {
    const option = document.createElement('option');

    option.value = name;
    option.textContent = name;

    countrySelect.appendChild(option);
  });


  // ========================================
  // 07. INITIALIZE LEAFLET MAP
  // ========================================

  if (window.L) {

    map = L.map(mapEl, {
      zoomControl: true,
      minZoom: 2,
      maxZoom: 12,
      worldCopyJump: true,
      scrollWheelZoom: false
    }).setView([18, 8], 2);

    layers = L.layerGroup().addTo(map);


    // CARTO BASEMAP
    // API key is configured in trace.html

    const key = String(
      window.BENIN_CARTO_KEY || ''
    ).trim();

    const url =
      'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'
      + (key ? '?key=' + encodeURIComponent(key) : '');

    const tile = L.tileLayer(url, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors ' +
        '&copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
      maxZoom: 19
    }).addTo(map);

    map.attributionControl.setPrefix(false);


    // Tile error message

    tile.on('tileerror', () => {

      if (!mapEl.querySelector('.benin-tile-warning')) {

        const warning = document.createElement('p');

        warning.className = 'benin-tile-warning';

        warning.textContent =
          'Basemap tiles did not load. ' +
          'Check the CARTO key / domain access. ' +
          'Data markers remain available.';

        mapEl.appendChild(warning);
      }
    });


    // MARKER CLUSTER

    if (L.markerClusterGroup) {

      markerCluster = L.markerClusterGroup({

        showCoverageOnHover: false,

        spiderfyOnMaxZoom: true,

        disableClusteringAtZoom: 9,

        maxClusterRadius: 42,

        iconCreateFunction: cluster => {

          const total = cluster
            .getAllChildMarkers()
            .reduce(
              (sum, marker) =>
                sum + (marker._beninInstitutionCount || 1),
              0
            );

          return L.divIcon({
            className: 'benin-cluster-icon',
            html: `<span>${fmt(total)}</span>`,
            iconSize: [38, 38],
            iconAnchor: [19, 19]
          });
        }

      });

      map.addLayer(markerCluster);
    }

  } else {

    mapEl.innerHTML = `
      <p class="benin-map-error">
        The Leaflet library is missing.
        Check its script tag in trace.html.
      </p>
    `;
  }


  // ========================================
  // 08. GET INSTITUTION POSITION
  // ========================================

  function getPosition(institution) {

    const matched = locations[
      String(institution.id)
    ];

    if (
      matched &&
      Number.isFinite(matched.lat) &&
      Number.isFinite(matched.lng)
    ) {

      return {
        lat: matched.lat,
        lng: matched.lng,
        city: matched.city,
        accuracy: 'city',
        label: matched.city + ', ' + institution.country
      };
    }

    const centre = centres[institution.country];

    if (centre && centre.length === 2) {

      return {
        lat: centre[0],
        lng: centre[1],
        city: 'Unknown city',
        accuracy: 'country',
        label: institution.country +
          ' (country-level only)'
      };
    }

    return null;
  }


  // ========================================
  // 09. FILTER INSTITUTIONS
  // ========================================

  function visibleRows() {

    return institutions
      .filter(hasCategory)

      .filter(institution =>
        country === 'all' ||
        institution.country === country
      )

      .filter(institution => {

        if (!query) return true;

        const city =
          getPosition(institution)?.city || '';

        return (
          institution.name
            .toLocaleLowerCase()
            .includes(query) ||

          institution.country
            .toLocaleLowerCase()
            .includes(query) ||

          city
            .toLocaleLowerCase()
            .includes(query)
        );
      });
  }


  // ========================================
  // 10. GROUP INSTITUTIONS BY CITY
  // ========================================

  function groupedCityPins(rows) {

    const result = new Map();

    rows.forEach(institution => {

      const position = getPosition(institution);

      if (!position) return;

      const groupKey =
        position.accuracy === 'city'
          ? `${institution.country}|${position.city}|city`
          : `${institution.country}|unknown|country`;

      if (!result.has(groupKey)) {

        result.set(groupKey, {
          key: groupKey,
          ...position,
          country: institution.country,
          records: []
        });
      }

      result.get(groupKey)
        .records.push(institution);
    });

    return [...result.values()];
  }


  // ========================================
  // 11. GROUP BY COUNTRY
  // ========================================

  function countryPins(rows) {

    const result = new Map();

    rows.forEach(institution => {

      const position = centres[institution.country];

      if (!position) return;

      if (!result.has(institution.country)) {

        result.set(institution.country, {

          key: institution.country,

          lat: position[0],
          lng: position[1],

          country: institution.country,
          city: institution.country,

          records: [],

          accuracy: 'country-total'
        });
      }

      result.get(institution.country)
        .records.push(institution);
    });

    return [...result.values()];
  }


  // ========================================
  // 12. CUSTOM PIN STYLE
  // ========================================

  function pinIcon(group) {

    const estimated =
      group.accuracy === 'country';

    const count = group.records.length;

    const color = COLOR[category];

    return L.divIcon({

      className: 'benin-pin-holder',

      html: `
        <div
          class="benin-pin ${
            estimated ? 'benin-pin--estimated' : ''
          }"
          style="--pin-color:${color}"
          aria-hidden="true">

          ${count > 1 ? fmt(count) : ''}

        </div>
      `,

      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  }


  // ========================================
  // 13. SELECT LOCATION
  // ========================================

  function showGroup(group) {

    selectedGroup = group.key;

    update();

    if (map) {

      map.flyTo(
        [group.lat, group.lng],

        Math.max(
          map.getZoom(),
          group.accuracy === 'country' ? 3 : 5
        ),

        { duration: 0.55 }
      );
    }
  }


  // ========================================
  // 14. DRAW MAP MARKERS
  // ========================================

  function draw(rows) {

    if (!map) return [];

    layers.clearLayers();

    if (markerCluster) {
      markerCluster.clearLayers();
    }

    const groups =
      view === 'countries'
        ? countryPins(rows)
        : groupedCityPins(rows);

    groups.forEach(group => {

      let marker;

      if (view === 'countries') {

        marker = L.circleMarker(
          [group.lat, group.lng],
          {
            radius:
              7 + Math.sqrt(group.records.length) * 2.2,

            weight: 1,
            color: '#F1EAE0',
            fillColor: COLOR[category],
            fillOpacity: 0.82,
            opacity: 0.9
          }
        );

      } else {

        marker = L.marker(
          [group.lat, group.lng],
          {
            icon: pinIcon(group),
            title: group.label
          }
        );

        marker._beninInstitutionCount =
          group.records.length;
      }

      const locationName =
        view === 'countries'
          ? group.country
          : group.label;

      marker.bindTooltip(
        `
          <b>${escapeHTML(locationName)}</b>
          <br>
          ${fmt(group.records.length)}
          institution${group.records.length === 1 ? '' : 's'}
          ${
            group.accuracy === 'country'
              ? ' · estimated country position'
              : ''
          }
        `,
        { direction: 'top' }
      );

      marker.on('click', () => {
        showGroup(group);
      });

      if (
        view === 'institutions' &&
        markerCluster &&
        group.accuracy === 'city'
      ) {

        markerCluster.addLayer(marker);

      } else {

        layers.addLayer(marker);
      }
    });

    return groups;
  }


  // ========================================
  // 15. INSTITUTION LIST ITEM
  // ========================================

  function recordHTML(institution) {

    const position = getPosition(institution);

    const categories = [
      institution.holding ? 'Holding' : '',
      institution.restituting ? 'Restitution-related' : '',
      institution.archival ? 'Archival' : ''
    ]
      .filter(Boolean)
      .join(' · ');

    const count =
      institution.holdingObjects !== null &&
      Number.isFinite(institution.holdingObjects)

        ? ` · ${fmt(institution.holdingObjects)} documented objects`
        : '';

    const locationText =
      position?.accuracy === 'city'

        ? '◉ Approximate city centre: ' +
          escapeHTML(position.city)

        : '◌ City unknown - country-level estimate';

    return `
      <li class="benin-institution">

        <button
          type="button"
          class="benin-institution-focus"
          data-benin-record="${escapeHTML(institution.id)}">

          ${escapeHTML(institution.name)}

        </button>

        <div class="benin-institution-info">

          ${escapeHTML(institution.country)}
          · ${escapeHTML(categories)}
          ${count}

        </div>

        <div class="benin-institution-location">
          ${locationText}
        </div>

      </li>
    `;
  }


  // ========================================
  // 16. UPDATE MAP & RIGHT PANEL
  // ========================================

  function update() {
    root.dataset.beninCategory = category;
    const rows = visibleRows();

    // Notify other charts of current selection

    window.dispatchEvent(
      new CustomEvent('benin:map-selection', {
        detail: {
          country,
          category,
          view
        }
      })
    );

    const groups = draw(rows);

    const active = groups.find(
      group => group.key === selectedGroup
    );

    if (!active) {
      selectedGroup = null;
    }

    const shown = active ? active.records : rows;

    const nCountries = new Set(
      rows.map(x => x.country)
    ).size;

    const cityCount = rows.filter(
      x => getPosition(x)?.accuracy === 'city'
    ).length;

    const unknown = rows.length - cityCount;

    const obj = shown.reduce(
      (sum, x) =>
        sum + (
          Number.isFinite(x.holdingObjects)
            ? x.holdingObjects
            : 0
        ),
      0
    );


    // ======================================
    // MAP CAPTION
    // ======================================

    if (resultCount) {

      resultCount.textContent =
        `${fmt(rows.length)} matching institutions · ` +
        `${fmt(nCountries)} countries · ` +
        `${fmt(cityCount)} approximate-city / ` +
        `${fmt(unknown)} country-level`;
    }

    if (legend) {

      legend.textContent =
        view === 'countries'

          ? 'Country circles summarize institutions in the selected category.'

          : 'Click a city pin to explore institutions. ' +
            'Grouped pins represent multiple institutions.';
    }


    // ======================================
    // PANEL LOCATION HEADING
    // ======================================

    const heading = active

      ? (
        view === 'countries'
          ? active.country
          : active.label
      )

      : (
        country === 'all'
          ? 'WORLDWIDE'
          : country
      );


    // ======================================
    // MUSEUM NOIR — KPI SUMMARY
    // ======================================

    const statsHtml = `

      <div class="benin-stat-grid">

        <!-- INSTITUTION COUNT -->

        <div class="benin-stat">

          <strong class="benin-stat-value">
            ${fmt(shown.length)}
          </strong>

          <span class="benin-stat-label">
            ${
              shown.length === 1
                ? 'Institution'
                : 'Institutions'
            }
          </span>

        </div>


        <!-- OBJECT RECORD COUNT -->

        ${
          category === 'holding'
            ? `
              <div class="benin-stat benin-stat-accent">

                <strong class="benin-stat-value">
                  ${fmt(obj)}
                </strong>

                <span class="benin-stat-label">
                  Object records
                </span>

              </div>
            `
            : ''
        }

      </div>


      ${
        category === 'holding'
          ? `
            <p class="benin-stat-note">
              Sum of displayed object records,
              not unique objects worldwide.
            </p>
          `
          : ''
      }
    `;


    // ======================================
    // PANEL LOCATION ACCURACY
    // ======================================

    const locationWarning =
      active && view === 'institutions'

        ? `
          <p class="benin-location-warning">

            ${
              active.accuracy === 'city'

                ? 'Approximate city centre - not a verified building address.'

                : 'Estimated country centre - city not identified.'
            }

          </p>
        `

        : '';


    // ======================================
    // SHOW ALL BUTTON
    // ======================================

    const clearButton = active

      ? `
        <button
          type="button"
          class="benin-clear-place"
          id="benin-clear-place">

          ← Show all matching institutions

        </button>
      `

      : '';


    // ======================================
    // INSTITUTION DIRECTORY
    // ======================================

    const directory = shown.length

      ? `

        <ol class="benin-institution-list">

          ${
            shown.slice(0, 80)
              .map(recordHTML)
              .join('')
          }

        </ol>

        ${
          shown.length > 80

            ? `
              <p class="benin-panel-foot">
                Showing first 80 institutions.
                Filter by country or search for more.
              </p>
            `

            : ''
        }

      `

      : `
        <p class="benin-empty">
          No matching institutions.
          Clear your search or filters.
        </p>
      `;


    // ======================================
    // RENDER RIGHT INFORMATION PANEL
    // ======================================

    info.innerHTML = `

      <!-- MAIN STATISTICS -->

      <div class="benin-panel-top">

        <span class="benin-panel-kicker">
          ${escapeHTML(heading)}
        </span>

        <h3>
          ${escapeHTML(TITLE[category])}
        </h3>

        ${statsHtml}

        ${locationWarning}

        ${clearButton}

      </div>


      <!-- INSTITUTION LIST -->

      ${directory}


      <!-- SOURCE / NOTES -->

      <p class="benin-panel-foot">

        Locations represent approximate city
        centres or country centres,
        not verified museum addresses.

        Categories overlap.
        Restitution-related does not mean
        physical return has been completed.

        <br>

        <a
          href="https://digitalbenin.org/institutions"
          target="_blank"
          rel="noopener noreferrer">

          Digital Benin institutions ↗

        </a>

      </p>
    `;


    // ======================================
    // CLEAR SELECTED LOCATION
    // ======================================

    info.querySelector('#benin-clear-place')
      ?.addEventListener('click', () => {

        selectedGroup = null;

        update();
      });


    // ======================================
    // CLICK INSTITUTION NAME
    // ======================================

    info.querySelectorAll('[data-benin-record]')
      .forEach(button => {

        button.addEventListener('click', () => {

          const institution = institutions.find(
            x =>
              String(x.id) ===
              button.dataset.beninRecord
          );

          const position =
            institution && getPosition(institution);

          if (position && map) {

            view = 'institutions';

            selectedGroup = null;

            country = institution.country;

            countrySelect.value = country;

            query = '';
            search.value = '';

            update();

            map.flyTo(
              [position.lat, position.lng],
              position.accuracy === 'city' ? 7 : 4,
              { duration: 0.6 }
            );
          }
        });
      });


    // ======================================
    // UPDATE ACTIVE FILTER BUTTONS
    // ======================================

    categoryButtons.forEach(button => {

      const activeButton =
        button.dataset.beninMode === category;

      button.classList.toggle(
        'active',
        activeButton
      );

      button.setAttribute(
        'aria-pressed',
        String(activeButton)
      );
    });


    // ======================================
    // UPDATE MAP VIEW BUTTONS
    // ======================================

    viewButtons.forEach(button => {

      const activeButton =
        button.dataset.beninView === view;

      button.classList.toggle(
        'active',
        activeButton
      );

      button.setAttribute(
        'aria-pressed',
        String(activeButton)
      );
    });
  }


  // ========================================
  // 17. RESTORE WORLD VIEW
  // ========================================

  function restoreZoom() {

    if (map) {

      map.flyTo(
        [18, 8],
        2,
        { duration: 0.6 }
      );
    }
  }


  // ========================================
  // 18. MAP VIEW BUTTONS
  // ========================================

  viewButtons.forEach(button => {

    button.addEventListener('click', () => {

      view = button.dataset.beninView;

      selectedGroup = null;

      update();
      restoreZoom();
    });
  });


  // ========================================
  // 19. CATEGORY FILTERS
  // ========================================

  categoryButtons.forEach(button => {

    button.addEventListener('click', () => {

      category = button.dataset.beninMode;

      country = 'all';

      countrySelect.value = 'all';

      selectedGroup = null;

      if (categorySelect) {
        categorySelect.value = category;
      }

      update();
      restoreZoom();
    });
  });


  // ========================================
  // 20. COUNTRY FILTER
  // ========================================

  countrySelect.addEventListener('change', () => {

    country = countrySelect.value;

    selectedGroup = null;

    update();

    if (map) {

      if (
        country === 'all' ||
        !centres[country]
      ) {

        restoreZoom();

      } else {

        map.flyTo(
          centres[country],
          4,
          { duration: 0.6 }
        );
      }
    }
  });


  // ========================================
  // 21. ALTERNATIVE CATEGORY SELECT
  // ========================================

  categorySelect?.addEventListener('change', () => {

    category = categorySelect.value;

    selectedGroup = null;

    update();
  });


  // ========================================
  // 22. SEARCH
  // ========================================

  search.addEventListener('input', () => {

    query = search.value
      .trim()
      .toLocaleLowerCase();

    selectedGroup = null;

    update();
  });


  // ========================================
  // 23. RESET
  // ========================================

  reset.addEventListener('click', () => {

    category = 'holding';

    view = 'institutions';

    country = 'all';

    query = '';

    selectedGroup = null;

    search.value = '';

    countrySelect.value = 'all';

    if (categorySelect) {
      categorySelect.value = 'holding';
    }

    update();
    restoreZoom();
  });


  // ========================================
  // 24. INITIAL RENDER
  // ========================================

  update();


  // ========================================
  // 25. FIX MAP SIZE AFTER PAGE LOAD
  // ========================================

  window.addEventListener(
    'load',

    () => {
      if (map) {
        map.invalidateSize();
      }
    },

    { once: true }
  );

})();
