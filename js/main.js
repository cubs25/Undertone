/* ============================================================
   PASAJERO — main.js
   ============================================================ */

(function () {
    'use strict';

    var YOUTUBE_SRC = 'https://www.youtube.com/embed/Ascdiik6BQI';

    var thumb     = document.getElementById('trailerThumb');
    var playBtn   = document.getElementById('playBtn');
    var overlay   = document.getElementById('modalOverlay');
    var closeBtn  = document.getElementById('modalClose');
    var iframe    = document.getElementById('youtubeFrame');
    var scrollBtn = document.getElementById('scrollHint');

    /* ── Abrir modal ── */
    function openModal() {
        iframe.src = YOUTUBE_SRC;
        overlay.classList.add('is-open');
        document.body.style.overflow = 'hidden';
        setTimeout(function () { closeBtn.focus(); }, 50);
    }

    /* ── Cerrar modal ── */
    function closeModal() {
        overlay.classList.remove('is-open');
        document.body.style.overflow = '';
        setTimeout(function () { iframe.src = ''; }, 350);
    }

    if (thumb) {
        thumb.addEventListener('click', openModal);
        thumb.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(); }
        });
    }
    if (playBtn) playBtn.addEventListener('click', function (e) { e.stopPropagation(); openModal(); });
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (overlay) overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeModal();
    });

    if (overlay) {
        overlay.addEventListener('keydown', function (e) {
            if (e.key !== 'Tab') return;
            var focusable = overlay.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
            var first = focusable[0], last = focusable[focusable.length - 1];
            if (e.shiftKey) { if (document.activeElement === first) { e.preventDefault(); last.focus(); } }
            else            { if (document.activeElement === last)  { e.preventDefault(); first.focus(); } }
        });
    }

    /* ── Scroll hint ── */
    if (scrollBtn) {
        scrollBtn.addEventListener('click', function () {
            var trailer = document.querySelector('.trailer-section');
            if (trailer) trailer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

   
    /* ════════════════════════════════════════════════════
       SLIDER GALERÍA
       Estructura real del HTML:
         .galeria-slider
           .slider-container
             .slider-counter
             img.active, img, img ...
           .slider-controls
             button.slider-prev
             button.slider-next
    ════════════════════════════════════════════════════ */
    var sliderContainer = document.querySelector('.slider-container');
    var prevBtn         = document.querySelector('.slider-prev');
    var nextBtn         = document.querySelector('.slider-next');
    var counterEl       = document.querySelector('.slider-counter');

    if (sliderContainer) {
        var images    = sliderContainer.querySelectorAll('img');
        var total     = images.length;
        var current   = 0;
        var autoTimer = null;
        var paused    = false;
        var dragStart = 0;
        var dragging  = false;
        var threshold = 50;

        /* ── Ir a slide ── */
        function goTo(index) {
            images[current].classList.remove('active');
            current = (index + total) % total;
            images[current].classList.add('active');
            if (counterEl) counterEl.textContent = (current + 1) + ' / ' + total;
        }

        /* ── Autoplay ── */
        function startAuto() {
            clearInterval(autoTimer);
            autoTimer = setInterval(function () {
                if (!paused) goTo(current + 1);
            }, 3500);
        }

        /* ── Flechas ── */
        if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1); startAuto(); });
        if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1); startAuto(); });

        /* ── Teclado ── */
        sliderContainer.setAttribute('tabindex', '0');
        sliderContainer.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft')  { goTo(current - 1); startAuto(); }
            if (e.key === 'ArrowRight') { goTo(current + 1); startAuto(); }
        });

        /* ── Hover: pausa + zoom via CSS ── */
        var galSlider = document.querySelector('.galeria-slider');
        if (galSlider) {
            galSlider.addEventListener('mouseenter', function () { paused = true; });
            galSlider.addEventListener('mouseleave', function () { paused = false; });
        }

        /* ── Drag mouse ── */
        sliderContainer.addEventListener('mousedown', function (e) {
            dragStart = e.clientX;
            dragging  = true;
        });
        document.addEventListener('mouseup', function (e) {
            if (!dragging) return;
            dragging = false;
            var diff = dragStart - e.clientX;
            if (Math.abs(diff) > threshold) { goTo(diff > 0 ? current + 1 : current - 1); startAuto(); }
        });

        /* ── Swipe táctil ── */
        sliderContainer.addEventListener('touchstart', function (e) {
            dragStart = e.touches[0].clientX;
        }, { passive: true });
        sliderContainer.addEventListener('touchend', function (e) {
            var diff = dragStart - e.changedTouches[0].clientX;
            if (Math.abs(diff) > threshold) { goTo(diff > 0 ? current + 1 : current - 1); startAuto(); }
        });

        /* ── Init ── */
        goTo(0);
        startAuto();
    }

})();

/* ════════════════════════════════════════════════════
   TO TOP BUTTON
════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function () {
    var toTop = document.getElementById('toTopBtn');
    if (!toTop) return;

    window.addEventListener('scroll', function () {
        toTop.classList.toggle('visible', window.scrollY > 400);
    });

    toTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
});
/* ════════════════════════════════════════════════════
   PROGRAMACIÓN — BUSCADOR DE CINES
   Carga data/cines.json, mismo motor que app.js
   adaptado a las clases del sitio Pasajero
════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var cinesData = [];
  var cineMasCercano = null;

  var select    = document.getElementById('citySelect');
  var search    = document.getElementById('searchCine');
  var list      = document.getElementById('cineList');
  var divCercano = document.getElementById('cineCercano');

  if (!select || !list) return; /* sección no presente */

  /* ── Haversine ── */
  function kmEntre(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat/2)**2 +
            Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) *
            Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  /* ── Render cine ── */
  function crearCineEl(cine, ciudad, estado, esCercano) {
    var div = document.createElement('div');
    var tipo = (cine.tipo || '').toLowerCase();
    div.className = 'prog-cine prog-cine--' + tipo;
    if (esCercano) div.classList.add('prog-cine--cercano');

    var horariosPills = '';
    if (cine.horarios && cine.horarios.length) {
      horariosPills = '<div class="prog-horarios">' +
        cine.horarios.map(function(h) {
          return '<span class="prog-pill">' + h + '</span>';
        }).join('') +
      '</div>';
    }

    div.innerHTML =
      '<div class="prog-cine-nombre">' + cine.nombre + '</div>' +
      '<div class="prog-cine-lugar">' + estado + ' · ' + ciudad + '</div>' +
      horariosPills;

    return div;
  }

  /* ── Render por ciudad ── */
  function renderCiudad(ciudad) {
    list.innerHTML = '';
    var entry = cinesData.find(function(c) { return c.ciudad === ciudad; });
    if (!entry) return;
    entry.cines.forEach(function(cine) {
      var esCercano = cineMasCercano && cine.nombre === cineMasCercano.nombre;
      list.appendChild(crearCineEl(cine, entry.ciudad, entry.estado, esCercano));
    });
  }

  /* ── Render búsqueda libre ── */
  function renderBusqueda(txt) {
    list.innerHTML = '';
    var found = 0;
    cinesData.forEach(function(entry) {
      entry.cines.forEach(function(cine) {
        if (
          cine.nombre.toLowerCase().includes(txt) ||
          entry.ciudad.toLowerCase().includes(txt) ||
          entry.estado.toLowerCase().includes(txt)
        ) {
          var esCercano = cineMasCercano && cine.nombre === cineMasCercano.nombre;
          list.appendChild(crearCineEl(cine, entry.ciudad, entry.estado, esCercano));
          found++;
        }
      });
    });
    if (!found) {
      list.innerHTML = '<p class="prog-empty">Sin resultados para "' + txt + '"</p>';
    }
  }

  /* ── Render todas ── */
  function renderTodas() {
    list.innerHTML = '';
    cinesData.forEach(function(entry) {
      entry.cines.forEach(function(cine) {
        var esCercano = cineMasCercano && cine.nombre === cineMasCercano.nombre;
        list.appendChild(crearCineEl(cine, entry.ciudad, entry.estado, esCercano));
      });
    });
  }

  /* ── Eventos ── */
  select.addEventListener('change', function() {
    search.value = '';
    if (select.value) renderCiudad(select.value);
    else list.innerHTML = '<p class="prog-empty">Selecciona una ciudad o busca tu cine</p>';
  });

  search.addEventListener('input', function() {
    var txt = search.value.trim().toLowerCase();
    select.value = '';
    if (txt.length >= 2) renderBusqueda(txt);
    else list.innerHTML = '<p class="prog-empty">Selecciona una ciudad o busca tu cine</p>';
  });

  /* ── Cargar JSON ── */
  fetch('data/cines.json')
    .then(function(r) { return r.json(); })
    .then(function(data) {
      cinesData = data;

      /* Llenar select */
      var ciudades = data.map(function(c) { return c.ciudad; }).sort();
      ciudades.forEach(function(ciudad) {
        var op = document.createElement('option');
        op.value = ciudad;
        op.textContent = ciudad;
        select.appendChild(op);
      });

      /* Render inicial — lista vacía hasta que el usuario elige */
      list.innerHTML = '<p class="prog-empty">Selecciona una ciudad o busca tu cine</p>';

      /* Geolocalización */
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(pos) {
          var lat = pos.coords.latitude;
          var lng = pos.coords.longitude;
          var distMin = Infinity;
          var ciudadCercana = null, estadoCercano = null;

          data.forEach(function(entry) {
            entry.cines.forEach(function(cine) {
              if (!cine.lat) return;
              var d = kmEntre(lat, lng, cine.lat, cine.lng);
              if (d < distMin) {
                distMin = d;
                cineMasCercano = cine;
                ciudadCercana = entry.ciudad;
                estadoCercano = entry.estado;
              }
            });
          });

          if (cineMasCercano && divCercano) {
            var horariosPills = '';
            if (cineMasCercano.horarios && cineMasCercano.horarios.length) {
              horariosPills = '<div class="prog-horarios">' +
                cineMasCercano.horarios.map(function(h) {
                  return '<span class="prog-pill">' + h + '</span>';
                }).join('') +
              '</div>';
            }
            divCercano.innerHTML =
              '<div class="cercano-card">' +
                '<div class="cercano-label">📍 Cine más cercano</div>' +
                '<div class="cercano-nombre">' + cineMasCercano.nombre + '</div>' +
                '<div class="cercano-lugar">' + estadoCercano + ' · ' + ciudadCercana + '</div>' +
                '<div class="cercano-distancia">' + distMin.toFixed(1) + ' km</div>' +
                horariosPills +
              '</div>';
          }

          /* Auto-seleccionar ciudad cercana en el combo,
             pero NO poblar la lista — el usuario decide cuándo ver */
          if (ciudadCercana) {
            select.value = ciudadCercana;
          }
        });
      }
    })
    .catch(function(err) {
      console.warn('cines.json no disponible:', err);
      list.innerHTML = '<p class="prog-empty">Programación próximamente</p>';
    });

})();