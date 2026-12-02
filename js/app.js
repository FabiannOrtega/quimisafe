
/* =========================================================
   QUIMISAFE
   Aplicación principal
   ========================================================= */

(() => {
  "use strict";

  const products = Array.isArray(window.QUIMISAFE_PRODUCTS)
    ? window.QUIMISAFE_PRODUCTS
    : [];

  window.products = products;
  let inventoryRecords = [];

  const page = document.body.dataset.page || "inicio";

  const $ = (selector) => document.querySelector(selector);

  const escapeHTML = (value = "") =>
    String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);

  const safeArray = (value) =>
    Array.isArray(value) ? value : [];

  const safeText = (value, fallback = "No disponible") =>
    value ? escapeHTML(value) : fallback;

  /* =========================================================
     PICTOGRAMAS GHS
     ========================================================= */

  const ghsNames = {
    GHS01: "Explosivo",
    GHS02: "Inflamable",
    GHS03: "Comburente",
    GHS04: "Gas a presión",
    GHS05: "Corrosivo",
    GHS06: "Toxicidad aguda",
    GHS07: "Irritante o nocivo",
    GHS08: "Peligro grave para la salud",
    GHS09: "Peligroso para el ambiente"
  };

  /*
    Se intenta cargar el pictograma desde PubChem.
    Si el recurso no está disponible, se muestra el código
    como alternativa para evitar espacios vacíos.
  */

  function mostrarPictogramas(codigos = []) {
    const validCodes = safeArray(codigos).filter(code =>
      Object.prototype.hasOwnProperty.call(ghsNames, code)
    );

    if (!validCodes.length) {
      return '<p class="muted">Sin pictogramas registrados.</p>';
    }

    return `
      <div class="ghs-pictogramas">
        ${validCodes.map(code => `
          <div class="ghs-item">
            <img
              src="https://pubchem.ncbi.nlm.nih.gov/images/ghs/${code}.svg"
              alt="${escapeHTML(ghsNames[code])}"
              title="${escapeHTML(ghsNames[code])}"
              loading="lazy"
              onerror="this.style.display='none';this.nextElementSibling.style.display='block';"
            >
            <span class="ghs-fallback" style="display:none">
              ${escapeHTML(code)}
            </span>
            <small>${escapeHTML(ghsNames[code])}</small>
          </div>
        `).join("")}
      </div>
    `;
  }

  window.mostrarPictogramas = mostrarPictogramas;

  /* =========================================================
     NAVEGACIÓN
     ========================================================= */

  const navigation = [
    { id: "inicio", label: "Inicio", icon: "🏠", url: "index.html" },
    { id: "almacenamiento", label: "Almacenamiento", icon: "🧪", url: "almacenamiento.html" },
    { id: "manipulacion", label: "Manipulación", icon: "🥽", url: "manipulacion.html" },
    { id: "desecho", label: "Gestión de residuos", icon: "♻️", url: "desecho.html" },
    { id: "inventario", label: "Inventario", icon: "📦", url: "inventario.html" }
  ];

  function renderNavigation() {
    const links = navigation.map(item => `
      <a class="navlink ${page === item.id ? "active" : ""}"
         href="${item.url}"
         ${page === item.id ? 'aria-current="page"' : ""}>
        <span>${item.icon}</span>
        ${item.label}
      </a>
    `).join("");

    const sidebar = $("#nav");
    const mobile = $("#mobile-nav");

    if (sidebar) {
      sidebar.innerHTML = `
        <div class="side">
          <h3>MENÚ PRINCIPAL</h3>
          <nav>${links}</nav>
        </div>
      `;
    }

    if (mobile) {
      mobile.innerHTML = `
        <nav class="mobilebar">${links}</nav>
      `;
    }
  }

  /* =========================================================
     TARJETAS DE PRODUCTOS
     ========================================================= */

  function productCard(product) {
    return `
      <article class="card product-card">
        <div class="product-top">
          <span class="pill">${safeText(product.type, "Sustancia química")}</span>
        </div>

        <h3>${safeText(product.name)}</h3>

        <p><strong>Fórmula:</strong> ${safeText(product.formula)}</p>
        <p><strong>CAS:</strong> ${safeText(product.cas)}</p>

        ${mostrarPictogramas(product.ghs)}

        <p class="muted">${safeText(product.hazards)}</p>

        <button class="btn"
          type="button"
          onclick="detailById('${escapeHTML(product.id)}')">
          Ver ficha completa
        </button>
      </article>
    `;
  }

  function renderProductList(list = products) {
    if (!list.length) {
      return '<p>No hay productos registrados.</p>';
    }

    return `
      <div class="grid">
        ${list.map(productCard).join("")}
      </div>
    `;
  }

  /* =========================================================
     BÚSQUEDA DE PRODUCTOS
     ========================================================= */

  function searchBox() {
    return `
      <div class="toolbar">
        <input
          type="search"
          id="product-search"
          placeholder="Buscar producto químico..."
          aria-label="Buscar producto químico"
        >
      </div>
    `;
  }

  function activateSearch() {
    const search = $("#product-search");
    if (!search) return;

    search.addEventListener("input", () => {
      const term = search.value.trim().toLowerCase();

      const filtered = products.filter(product =>
        [
          product.name,
          product.formula,
          product.cas,
          product.type,
          product.hazards,
          product.storage,
          product.waste,
          ...safeArray(product.incompatibilities),
          ...safeArray(product.ppe)
        ].join(" ").toLowerCase().includes(term)
      );

      const container = $("#product-results");
      if (container) {
        if (page === "almacenamiento") {
          container.innerHTML = renderStorageList(filtered);
        } else if (page === "desecho") {
          container.innerHTML = renderWasteList(filtered);
        } else {
          container.innerHTML = renderProductList(filtered);
        }
      }
    });
  }

  /* =========================================================
     FICHA COMPLETA DEL PRODUCTO
     ========================================================= */

  function detailById(id, section = "complete") {
    const product = products.find(item =>
      String(item.id) === String(id)
    );

    if (!product) {
      alert("No se encontró el producto.");
      return;
    }

    const modal = $("#modal");
    const content = $("#modal-content");

    if (!modal || !content) return;

    const sectionLabels = {
      storage: "Almacenamiento",
      handling: "Manipulación",
      waste: "Gestión de residuos",
      complete: "Ficha completa"
    };
    const activeSection = Object.prototype.hasOwnProperty.call(sectionLabels, section)
      ? section
      : "complete";

    content.innerHTML = `
      <button class="modal-close"
        type="button"
        onclick="closeModal()">✕</button>

      <h2>${safeText(product.name)}</h2>
      <p class="modal-kicker">${sectionLabels[activeSection]}</p>
      ${renderProductSection(product, activeSection)}

      ${activeSection !== "complete" ? `
        <button class="btn secondary detail-full-button"
          type="button"
          onclick="detailById('${escapeHTML(product.id)}', 'complete')">
          Ver ficha completa
        </button>
      ` : ""}
    `;

    modal.classList.add("show");
    modal.style.display = "flex";
  }

  function renderProductSection(product, section) {
    if (section === "storage") {
      return `
        <p><strong>Tipo:</strong> ${safeText(product.type)}</p>
        <h3>Condiciones de almacenamiento</h3>
        <p>${safeText(product.storage)}</p>
        <h3>Incompatibilidades</h3>
        ${renderSimpleList(product.incompatibilities)}
        <div class="notice blue">
          <strong>Verificación:</strong>
          ${safeText(product.verification, "Confirmar con la FDS vigente y las condiciones reales del lugar.")}
        </div>
      `;
    }

    if (section === "handling") {
      const firstAid = product.firstAid || {};

      return `
        <p><strong>Palabra de advertencia:</strong> ${safeText(product.signalWord)}</p>
        <h3>Peligros principales</h3>
        <p>${safeText(product.hazards)}</p>
        <h3>Pictogramas GHS</h3>
        ${mostrarPictogramas(product.ghs)}
        <h3>Equipo de protección</h3>
        ${renderSimpleList(product.ppe)}
        <h3>Primeros auxilios</h3>
        <p><strong>Inhalación:</strong> ${safeText(firstAid.inhalation)}</p>
        <p><strong>Piel:</strong> ${safeText(firstAid.skin)}</p>
        <p><strong>Ojos:</strong> ${safeText(firstAid.eyes)}</p>
        <p><strong>Ingestión:</strong> ${safeText(firstAid.ingestion)}</p>
        <h3>Respuesta ante derrames</h3>
        <p>${safeText(product.spillResponse)}</p>
        <div class="notice blue">
          <strong>Verificación:</strong>
          ${safeText(product.verification, "Consultar la FDS vigente y los procedimientos institucionales.")}
        </div>
      `;
    }

    if (section === "waste") {
      return `
        <p><strong>Tipo de producto:</strong> ${safeText(product.type)}</p>
        <h3>Orientación para el residuo</h3>
        <p>${safeText(product.waste)}</p>
        <div class="notice red">
          No mezclar residuos ni verterlos al desagüe. Seguir la FDS vigente,
          los procedimientos institucionales y la normativa aplicable.
        </div>
        <p class="muted"><strong>Verificación:</strong>
          ${safeText(product.verification, "Confirmar la clasificación con la FDS vigente del proveedor.")}
        </p>
      `;
    }

    const physical = product.physicalProperties || {};
    const firstAid = product.firstAid || {};

    return `
      <div class="two">
        <p><strong>Fórmula:</strong> ${safeText(product.formula)}</p>
        <p><strong>CAS:</strong> ${safeText(product.cas)}</p>
        <p><strong>Tipo:</strong> ${safeText(product.type)}</p>
        <p><strong>Palabra de advertencia:</strong> ${safeText(product.signalWord)}</p>
      </div>

      <hr>

      <h3>Pictogramas de peligro GHS</h3>
      ${mostrarPictogramas(product.ghs)}

      <h3>Identificación de peligros</h3>
      <p>${safeText(product.hazards)}</p>
      <p><strong>Códigos H:</strong>
        ${safeArray(product.hazardCodes).map(escapeHTML).join(", ") || "No registrados"}
      </p>
      <p><strong>Consejos P:</strong>
        ${safeArray(product.precautionCodes).map(escapeHTML).join(", ") || "No registrados"}
      </p>

      <hr>

      <h3>Propiedades físicas</h3>
      <p><strong>Estado:</strong> ${safeText(physical.state)}</p>
      <p><strong>Apariencia:</strong> ${safeText(physical.appearance)}</p>
      <p><strong>Olor:</strong> ${safeText(physical.odor)}</p>
      <p><strong>Punto de ebullición:</strong> ${safeText(physical.boilingPoint)}</p>
      <p><strong>Densidad:</strong> ${safeText(physical.density)}</p>

      <hr>

      <h3>Almacenamiento</h3>
      <p>${safeText(product.storage)}</p>
      <h3>Incompatibilidades</h3>
      ${renderSimpleList(product.incompatibilities)}

      <hr>

      <h3>Equipo de protección personal</h3>
      ${renderSimpleList(product.ppe)}
      <h3>Primeros auxilios</h3>
      <p><strong>Inhalación:</strong> ${safeText(firstAid.inhalation)}</p>
      <p><strong>Piel:</strong> ${safeText(firstAid.skin)}</p>
      <p><strong>Ojos:</strong> ${safeText(firstAid.eyes)}</p>
      <p><strong>Ingestión:</strong> ${safeText(firstAid.ingestion)}</p>

      <hr>

      <h3>Respuesta ante derrames</h3>
      <p>${safeText(product.spillResponse)}</p>
      <h3>Gestión de residuos</h3>
      <p>${safeText(product.waste)}</p>
      <hr>

      <div class="notice">
        <strong>Verificación de seguridad:</strong>
        ${safeText(product.verification, "Consultar la FDS vigente del proveedor.")}
      </div>

      <p class="muted">
        Información orientativa para fines académicos.
        Verificar siempre la FDS vigente, concentración,
        condiciones reales y normativa aplicable.
        Esta ficha no autoriza operaciones ni eliminación de sustancias.
      </p>
    `;
  }

  function renderSimpleList(items) {
    const list = safeArray(items);

    if (!list.length) {
      return "<p>No hay información registrada.</p>";
    }

    return `
      <ul>
        ${list.map(item => `<li>${escapeHTML(item)}</li>`).join("")}
      </ul>
    `;
  }

  function closeModal() {
    const modal = $("#modal");
    if (!modal) return;

    modal.classList.remove("show");
    modal.style.display = "none";
  }

  window.detailById = detailById;
  window.detail = detailById;
  window.closeModal = closeModal;

  /* =========================================================
     INICIO
     ========================================================= */

  function renderHome() {
    return `
      <section class="home-hero">
        <div class="home-hero-copy">
          <span class="home-eyebrow">Seguridad química, más clara</span>
          <h2>Te damos la bienvenida a <span>QuimiSafe</span></h2>
          <p>
            Una guía práctica para consultar información sobre productos
            químicos y apoyar su manejo seguro, desde el almacenamiento
            hasta la gestión de sus residuos.
          </p>
          <div class="home-hero-actions">
            <a class="btn" href="#modulos">Explorar módulos</a>
            <a class="home-text-link" href="#guia">Cómo funciona <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div class="home-meaning">
          <span aria-hidden="true">🧪</span>
          <strong>¿Qué significa QuimiSafe?</strong>
          <p><b>Quimi</b> por química, <b>Safe</b> por seguridad.</p>
          <small>Información para tomar decisiones más conscientes y seguras.</small>
        </div>
      </section>

      <section class="home-modules" id="modulos" aria-labelledby="home-modules-title">
        <div class="home-section-heading">
          <div>
            <span class="home-eyebrow">Explora QuimiSafe</span>
            <h2 id="home-modules-title">¿Qué necesitas consultar?</h2>
          </div>
        </div>
          <div class="grid">
            <article class="card home-module-card">
              <span class="home-module-icon" aria-hidden="true">🧪</span>
              <h3>Almacenamiento</h3>
              <p>Consulta información de almacenamiento e incompatibilidades.</p>
              <a class="home-module-link" href="almacenamiento.html">Ir al módulo <span aria-hidden="true">→</span></a>
            </article>

            <article class="card home-module-card">
              <span class="home-module-icon" aria-hidden="true">🥽</span>
              <h3>Manipulación</h3>
              <p>Consulta peligros, EPP y medidas preventivas.</p>
              <a class="home-module-link" href="manipulacion.html">Ir al módulo <span aria-hidden="true">→</span></a>
            </article>

            <article class="card home-module-card">
              <span class="home-module-icon" aria-hidden="true">♻️</span>
              <h3>Gestión de residuos</h3>
              <p>Consulta orientaciones para la gestión de residuos químicos.</p>
              <a class="home-module-link" href="desecho.html">Ir al módulo <span aria-hidden="true">→</span></a>
            </article>

            <article class="card home-module-card">
              <span class="home-module-icon" aria-hidden="true">📦</span>
              <h3>Inventario y trazabilidad</h3>
              <p>Visualiza existencias, ubicaciones, lotes y alertas de vencimiento.</p>
              <a class="home-module-link" href="inventario.html">Ir al módulo <span aria-hidden="true">→</span></a>
            </article>
          </div>
      </section>

      <section class="home-guide" id="guia" aria-labelledby="home-guide-title">
        <div class="home-guide-content">
          <span class="home-eyebrow">Empieza aquí</span>
          <h2 id="home-guide-title">¿Cómo usar QuimiSafe?</h2>
          <p class="home-guide-intro">Encuentra orientación de forma sencilla en tres pasos.</p>
          <ol class="home-guide-steps">
            <li>
              <span>01</span>
              <div><strong>Elige una etapa</strong><p>Abre almacenamiento, manipulación o gestión de residuos.</p></div>
            </li>
            <li>
              <span>02</span>
              <div><strong>Busca o selecciona la sustancia</strong><p>Usa el buscador o selector disponible en el módulo.</p></div>
            </li>
            <li>
              <span>03</span>
              <div><strong>Revisa la orientación</strong><p>Consulta los datos y compáralos con la FDS vigente.</p></div>
            </li>
          </ol>
        </div>
        <aside class="home-guide-note">
          <span aria-hidden="true">ⓘ</span>
          <h3>Información de apoyo</h3>
          <p>QuimiSafe es una herramienta académica. No sustituye la FDS del proveedor, la capacitación ni los procedimientos de tu institución.</p>
          <a class="home-module-link" href="manipulacion.html">Revisar recomendaciones <span aria-hidden="true">→</span></a>
        </aside>
      </section>
    `;
  }

  /* =========================================================
     ALMACENAMIENTO
     ========================================================= */

  function renderStorage() {
    return `
      <section class="card mobile-page-intro">
        <h2>Almacenamiento seguro</h2>
        <p>
          Consulta las condiciones de almacenamiento y las
          incompatibilidades indicadas en las fichas de los productos.
        </p>

        ${searchBox()}
      </section>

      <div id="product-results" class="storage-results">
        ${renderStorageList()}
      </div>

      <div class="notice">
        La compatibilidad debe verificarse con la FDS vigente,
        la concentración, los materiales de los envases y las
        condiciones del lugar de almacenamiento.
      </div>
    `;
  }

  function renderStorageCard(product) {
    const incompatibilities = safeArray(product.incompatibilities);

    return `
      <article class="card storage-card">
        <div class="card-action-row">
          <span class="pill">${safeText(product.type, "Sustancia química")}</span>
          <span class="storage-icon" aria-hidden="true">🧪</span>
        </div>

        <h3>${safeText(product.name)}</h3>
        <p class="storage-guidance">${safeText(product.storage)}</p>

        ${incompatibilities.length ? `
          <div class="storage-incompatibilities">
            <strong>Segregar de:</strong>
            <span>${incompatibilities.slice(0, 3).map(escapeHTML).join(" · ")}</span>
          </div>
        ` : ""}

        <button class="btn"
          type="button"
          onclick="detailById('${escapeHTML(product.id)}', 'storage')">
          Ver almacenamiento
        </button>
      </article>
    `;
  }

  function renderStorageList(list = products) {
    if (!list.length) {
      return '<p class="empty">No hay productos que coincidan con la búsqueda.</p>';
    }

    return `
      <div class="grid">
        ${list.map(renderStorageCard).join("")}
      </div>
    `;
  }

  window.renderStorageList = renderStorageList;

  /* =========================================================
     MANIPULACIÓN
     ========================================================= */

  function renderHandling() {
    return `
      <section class="card mobile-page-intro handling-intro">
        <h2>Manipulación segura</h2>
        <p>
          Selecciona un producto para consultar sus peligros,
          pictogramas, equipo de protección y recomendaciones.
        </p>

        <div class="handling-select">
          <label for="handling-product">Producto químico</label>
          <select id="handling-product">
            <option value="">Selecciona una sustancia</option>
            ${products.map(product => `
              <option value="${escapeHTML(product.id)}">
                ${safeText(product.name)}
              </option>
            `).join("")}
          </select>
        </div>

        <div id="handling-details"></div>
      </section>

      <div class="notice">
        Utiliza la FDS y los procedimientos institucionales.
        Esta herramienta no sustituye la capacitación ni la evaluación de riesgos.
      </div>
    `;
  }

  function activateHandling() {
    const select = $("#handling-product");
    const details = $("#handling-details");

    if (!select || !details) return;

    select.addEventListener("change", () => {
      const product = products.find(item =>
        String(item.id) === String(select.value)
      );

      if (!product) {
        details.innerHTML = "";
        return;
      }

      details.innerHTML = `
        <div class="handling-result">
          <div class="handling-result-head">
            <span class="pill">${safeText(product.type, "Sustancia química")}</span>
            <h3>${safeText(product.name)}</h3>
          </div>

          <h4>Peligro principal</h4>
          <p>${safeText(product.hazards)}</p>

          <h4>Pictogramas GHS</h4>
          ${mostrarPictogramas(product.ghs)}

          <h4>Equipo de protección</h4>
          ${renderSimpleList(product.ppe)}

          <h4>Almacenamiento</h4>
          <p>${safeText(product.storage)}</p>

          <button class="btn"
            type="button"
            onclick="detailById('${escapeHTML(product.id)}')">
            Consultar ficha completa
          </button>
        </div>
      `;
    });
  }

  /* =========================================================
     GESTIÓN DE RESIDUOS
     ========================================================= */

  function renderWaste() {
    return `
      <section class="card mobile-page-intro">
        <h2>Gestión de residuos químicos</h2>

        <p>
          Consulta la información orientativa de los residuos
          asociados a cada producto.
        </p>

      </section>

      <section class="waste-process" aria-labelledby="waste-process-title">
        <div class="waste-process-heading">
          <span class="home-eyebrow">Guía general</span>
          <h2 id="waste-process-title">De la identificación a la entrega</h2>
          <p>La ruta exacta depende de la FDS, la contaminación del residuo y el procedimiento local.</p>
        </div>

        <div class="waste-process-grid">
          <article class="waste-process-card">
            <span>01</span>
            <h3>Identifica</h3>
            <p>Revisa la sustancia, su composición y la información vigente del proveedor.</p>
          </article>
          <article class="waste-process-card">
            <span>02</span>
            <h3>Separa</h3>
            <p>Mantén apartadas las corrientes incompatibles. No combines residuos desconocidos.</p>
          </article>
          <article class="waste-process-card">
            <span>03</span>
            <h3>Envasa y etiqueta</h3>
            <p>Usa recipientes compatibles e identificados conforme al protocolo institucional.</p>
          </article>
          <article class="waste-process-card">
            <span>04</span>
            <h3>Almacena y entrega</h3>
            <p>Usa la zona temporal designada y coordina la entrega según la normativa aplicable.</p>
          </article>
        </div>

        <div class="waste-process-reminder">
          <strong>Recuerda:</strong>
          no verter al desagüe ni tratar, neutralizar o mezclar residuos sin un procedimiento autorizado.
        </div>
      </section>

      <section class="card waste-search">
        ${searchBox()}
      </section>

      <div class="waste-alert" role="note">
        <span aria-hidden="true">⚠️</span>
        <p><strong>Prioriza la seguridad.</strong><br>Ante dudas, detén la clasificación y consulta a la persona responsable.</p>
      </div>

      <div id="product-results" class="waste-results">
        ${renderWasteList()}
      </div>

      <div class="notice">
        La orientación mostrada es académica. La clasificación, el etiquetado,
        el almacenamiento temporal y la entrega deben validarse con la FDS vigente,
        los responsables de seguridad y la normativa local.
      </div>
    `;
  }

  function renderWasteCard(product) {
    return `
      <article class="card waste-card">
        <div class="card-action-row">
          <span class="pill">${safeText(product.type, "Residuo químico")}</span>
          <span class="waste-icon" aria-hidden="true">♻️</span>
        </div>

        <h3>${safeText(product.name)}</h3>
        <p class="waste-guidance">${safeText(product.waste)}</p>

        <button class="btn"
          type="button"
          onclick="detailById('${escapeHTML(product.id)}', 'waste')">
          Ver gestión
        </button>
      </article>
    `;
  }

  function renderWasteList(list = products) {
    if (!list.length) {
      return '<p class="empty">No hay residuos que coincidan con la búsqueda.</p>';
    }

    return `
      <div class="grid">
        ${list.map(renderWasteCard).join("")}
      </div>
    `;
  }

  /* =========================================================
     INVENTARIO Y TRAZABILIDAD (DEMO)
     ========================================================= */

  function inventoryDateFromToday(dayOffset) {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function createDemoInventory() {
    const samples = [
      {
        productName: "Etanol",
        quantity: 4.5,
        unit: "L",
        minimum: 1,
        location: "Almacén A · Gabinete A-01",
        lot: "ET-26-014",
        expiryOffset: 18
      },
      {
        productName: "Acetona",
        quantity: 0.5,
        unit: "L",
        minimum: 1,
        location: "Almacén A · Gabinete A-02",
        lot: "AC-26-009",
        expiryOffset: 95
      },
      {
        productName: "Ácido clorhídrico",
        quantity: 2,
        unit: "L",
        minimum: 0.5,
        location: "Almacén B · Armario B-01",
        lot: "HCL-26-004",
        expiryOffset: 9
      },
      {
        productName: "Hidróxido de sodio",
        quantity: 3,
        unit: "kg",
        minimum: 1,
        location: "Almacén B · Armario B-03",
        lot: "NAOH-26-011",
        expiryOffset: 240
      },
      {
        productName: "Nitrato de potasio",
        quantity: 0.8,
        unit: "kg",
        minimum: 1,
        location: "Almacén C · Estante C-02",
        lot: "KNO3-26-002",
        expiryOffset: 170
      }
    ];

    return samples.map((sample, index) => {
      const product = products.find(item => item.name === sample.productName);
      if (!product) return null;

      return {
        id: `demo-${index + 1}`,
        productId: String(product.id),
        quantity: sample.quantity,
        unit: sample.unit,
        minimum: sample.minimum,
        location: sample.location,
        lot: sample.lot,
        expiry: inventoryDateFromToday(sample.expiryOffset)
      };
    }).filter(Boolean);
  }

  function inventoryProduct(record) {
    return products.find(item =>
      String(item.id) === String(record.productId)
    );
  }

  function inventoryDaysToExpiry(dateString) {
    if (!dateString) return NaN;

    const [year, month, day] = dateString.split("-").map(Number);
    const expiry = Date.UTC(year, month - 1, day);
    const today = new Date();
    const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());

    return Math.round((expiry - todayUtc) / 86400000);
  }

  function inventoryStatus(record) {
    const days = inventoryDaysToExpiry(record.expiry);
    const statuses = [];

    if (days < 0) {
      statuses.push({ label: "Vencido", className: "danger" });
    } else if (days <= 30) {
      statuses.push({ label: "Próximo a vencer", className: "warn" });
    }

    if (Number(record.quantity) <= Number(record.minimum)) {
      statuses.push({ label: "Bajo mínimo", className: "warn" });
    }

    if (!statuses.length) {
      statuses.push({ label: "En existencia", className: "good" });
    }

    return statuses;
  }

  function formatInventoryDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);

    return new Intl.DateTimeFormat("es-MX", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    }).format(new Date(Date.UTC(year, month - 1, day)));
  }

  function renderInventoryStats() {
    const expiring = inventoryRecords.filter(record => {
      const days = inventoryDaysToExpiry(record.expiry);
      return days >= 0 && days <= 30;
    }).length;
    const expired = inventoryRecords.filter(record =>
      inventoryDaysToExpiry(record.expiry) < 0
    ).length;
    const lowStock = inventoryRecords.filter(record =>
      Number(record.quantity) <= Number(record.minimum)
    ).length;

    return `
      <article class="inventory-stat">
        <span class="inventory-stat-icon">📦</span>
        <div><strong>${inventoryRecords.length}</strong><small>Registros</small></div>
      </article>
      <article class="inventory-stat">
        <span class="inventory-stat-icon warn">⏳</span>
        <div><strong>${expiring}</strong><small>Por vencer (30 días)</small></div>
      </article>
      <article class="inventory-stat">
        <span class="inventory-stat-icon danger">⚠️</span>
        <div><strong>${expired}</strong><small>Vencidos</small></div>
      </article>
      <article class="inventory-stat">
        <span class="inventory-stat-icon warn">📉</span>
        <div><strong>${lowStock}</strong><small>Bajo mínimo</small></div>
      </article>
    `;
  }

  function renderInventoryRecords(records = inventoryRecords) {
    if (!records.length) {
      return '<p class="empty">No hay registros que coincidan con la búsqueda.</p>';
    }

    return `
      <div class="inventory-record-grid">
        ${records.map(record => {
          const product = inventoryProduct(record);
          const days = inventoryDaysToExpiry(record.expiry);
          const expiryText = days < 0
            ? `Venció hace ${Math.abs(days)} días`
            : days === 0
              ? "Vence hoy"
              : `Vence el ${formatInventoryDate(record.expiry)}`;

          return `
            <article class="inventory-record">
              <div class="inventory-record-heading">
                <div>
                  <span class="pill">${safeText(product ? product.type : "Producto")}</span>
                  <h3>${safeText(product ? product.name : "Producto no disponible")}</h3>
                </div>
                <div class="inventory-statuses">
                  ${inventoryStatus(record).map(status => `
                    <span class="inventory-status ${status.className}">${status.label}</span>
                  `).join("")}
                </div>
              </div>

              <div class="inventory-record-details">
                <p><span>Existencia</span><strong>${escapeHTML(record.quantity)} ${escapeHTML(record.unit)}</strong></p>
                <p><span>Mínimo</span><strong>${escapeHTML(record.minimum)} ${escapeHTML(record.unit)}</strong></p>
                <p><span>Ubicación</span><strong>${safeText(record.location)}</strong></p>
                <p><span>Lote</span><strong>${safeText(record.lot)}</strong></p>
                <p><span>Caducidad</span><strong>${escapeHTML(expiryText)}</strong></p>
              </div>

              <div class="inventory-record-actions">
                <button class="btn secondary" type="button"
                  data-inventory-action="edit" data-inventory-id="${escapeHTML(record.id)}">
                  Editar
                </button>
                <button class="btn ghost" type="button"
                  data-inventory-action="remove" data-inventory-id="${escapeHTML(record.id)}">
                  Quitar
                </button>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderInventory() {
    if (!inventoryRecords.length) {
      inventoryRecords = createDemoInventory();
    }

    return `
      <section class="card inventory-intro">
        <div>
          <span class="home-eyebrow">Demo de control de existencias</span>
          <h2>Inventario y trazabilidad</h2>
          <p>Consulta ubicación, cantidad, lote y vencimiento de sustancias.</p>
        </div>
        <button class="btn" type="button" id="inventory-add">＋ Agregar registro</button>
      </section>

      <div class="inventory-demo-note" role="note">
        <span aria-hidden="true">ℹ️</span>
        <p><strong>Modo demostración:</strong> usa datos de ejemplo. Los cambios se mantienen solo en esta página y no se envían a un servidor.</p>
      </div>

      <section class="inventory-stats" id="inventory-stats" aria-label="Resumen del inventario">
        ${renderInventoryStats()}
      </section>

      <form class="card inventory-form" id="inventory-form" aria-labelledby="inventory-form-title" hidden>
        <div class="inventory-form-heading">
          <div>
            <span class="home-eyebrow">Trazabilidad</span>
            <h2 id="inventory-form-title">Registrar sustancia</h2>
          </div>
        </div>
        <div class="inventory-form-grid">
          <div class="field">
            <label for="inventory-product">Sustancia</label>
            <select id="inventory-product" name="productId" required>
              <option value="">Selecciona un producto</option>
              ${products.map(product => `
                <option value="${escapeHTML(product.id)}">${safeText(product.name)}</option>
              `).join("")}
            </select>
          </div>
          <div class="field">
            <label for="inventory-location">Ubicación</label>
            <input id="inventory-location" name="location" type="text" placeholder="Ej. Almacén A · Gabinete A-01" required>
          </div>
          <div class="field">
            <label for="inventory-quantity">Cantidad disponible</label>
            <input id="inventory-quantity" name="quantity" type="number" min="0" step="0.01" required>
          </div>
          <div class="field">
            <label for="inventory-unit">Unidad</label>
            <select id="inventory-unit" name="unit" required>
              <option value="L">Litros (L)</option>
              <option value="mL">Mililitros (mL)</option>
              <option value="kg">Kilogramos (kg)</option>
              <option value="g">Gramos (g)</option>
              <option value="envases">Envases</option>
            </select>
          </div>
          <div class="field">
            <label for="inventory-lot">Lote o referencia</label>
            <input id="inventory-lot" name="lot" type="text" placeholder="Ej. ET-26-014" required>
          </div>
          <div class="field">
            <label for="inventory-expiry">Fecha de vencimiento</label>
            <input id="inventory-expiry" name="expiry" type="date" required>
          </div>
          <div class="field">
            <label for="inventory-minimum">Existencia mínima para alerta</label>
            <input id="inventory-minimum" name="minimum" type="number" min="0" step="0.01" value="1" required>
          </div>
        </div>
        <div class="inventory-form-actions">
          <button class="btn" type="submit" id="inventory-save">Guardar registro</button>
          <button class="btn secondary" type="button" id="inventory-cancel">Cancelar</button>
        </div>
      </form>

      <section class="card inventory-list-section">
        <div class="inventory-list-heading">
          <div>
            <h2>Existencias registradas</h2>
            <p>Revisa los lotes, ubicaciones y alertas de ejemplo.</p>
          </div>
          <input type="search" id="inventory-search" placeholder="Buscar por sustancia, lote o ubicación" aria-label="Buscar en el inventario">
        </div>
        <div id="inventory-list" aria-live="polite">
          ${renderInventoryRecords()}
        </div>
      </section>

      <p class="inventory-footnote">Los umbrales de vencimiento y stock son ilustrativos. La gestión real debe configurarse según los procedimientos del sitio.</p>
      <p class="inventory-status-message" id="inventory-status" role="status" aria-live="polite"></p>
    `;
  }

  function updateInventoryView() {
    const stats = $("#inventory-stats");
    const list = $("#inventory-list");
    const search = $("#inventory-search");
    const term = search ? search.value.trim().toLowerCase() : "";

    if (stats) stats.innerHTML = renderInventoryStats();

    if (list) {
      const filtered = inventoryRecords.filter(record => {
        const product = inventoryProduct(record);
        const searchable = [
          product ? product.name : "",
          product ? product.type : "",
          record.location,
          record.lot,
          record.expiry
        ].join(" ").toLowerCase();

        return searchable.includes(term);
      });

      list.innerHTML = renderInventoryRecords(filtered);
    }
  }

  function activateInventory() {
    const form = $("#inventory-form");
    const addButton = $("#inventory-add");
    const cancelButton = $("#inventory-cancel");
    const list = $("#inventory-list");
    const search = $("#inventory-search");
    const statusMessage = $("#inventory-status");

    if (!form || !addButton || !cancelButton || !list) return;

    const closeForm = () => {
      form.reset();
      delete form.dataset.editingId;
      form.hidden = true;
      $("#inventory-form-title").textContent = "Registrar sustancia";
      $("#inventory-save").textContent = "Guardar registro";
    };

    addButton.addEventListener("click", () => {
      closeForm();
      form.hidden = false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    cancelButton.addEventListener("click", closeForm);

    form.addEventListener("submit", event => {
      event.preventDefault();
      const formData = new FormData(form);
      const record = {
        id: form.dataset.editingId || `demo-${Date.now()}`,
        productId: String(formData.get("productId")),
        location: String(formData.get("location")).trim(),
        quantity: Number(formData.get("quantity")),
        unit: String(formData.get("unit")),
        lot: String(formData.get("lot")).trim(),
        expiry: String(formData.get("expiry")),
        minimum: Number(formData.get("minimum"))
      };

      const existingIndex = inventoryRecords.findIndex(item =>
        item.id === form.dataset.editingId
      );

      if (existingIndex >= 0) {
        inventoryRecords[existingIndex] = record;
      } else {
        inventoryRecords.unshift(record);
      }

      closeForm();
      updateInventoryView();
      if (statusMessage) statusMessage.textContent = "Registro actualizado en esta demostración.";
    });

    if (search) {
      search.addEventListener("input", updateInventoryView);
    }

    list.addEventListener("click", event => {
      const button = event.target.closest("button[data-inventory-action]");
      if (!button) return;

      const record = inventoryRecords.find(item =>
        item.id === button.dataset.inventoryId
      );
      if (!record) return;

      if (button.dataset.inventoryAction === "edit") {
        form.elements.namedItem("productId").value = record.productId;
        form.elements.namedItem("location").value = record.location;
        form.elements.namedItem("quantity").value = record.quantity;
        form.elements.namedItem("unit").value = record.unit;
        form.elements.namedItem("lot").value = record.lot;
        form.elements.namedItem("expiry").value = record.expiry;
        form.elements.namedItem("minimum").value = record.minimum;
        form.dataset.editingId = record.id;
        form.hidden = false;
        $("#inventory-form-title").textContent = "Editar registro";
        $("#inventory-save").textContent = "Guardar cambios";
        form.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      if (button.dataset.inventoryAction === "remove") {
        inventoryRecords = inventoryRecords.filter(item => item.id !== record.id);
        updateInventoryView();
        if (statusMessage) statusMessage.textContent = "Registro quitado de esta demostración.";
      }
    });
  }

  /* =========================================================
     INICIALIZACIÓN
     ========================================================= */

  function init() {
    renderNavigation();

    const content = $("#content");

    if (!content) {
      console.error("No se encontró el elemento #content.");
      return;
    }

    switch (page) {
      case "inicio":
        content.innerHTML = renderHome();
        break;

      case "almacenamiento":
        content.innerHTML = renderStorage();
        break;

      case "manipulacion":
        content.innerHTML = renderHandling();
        activateHandling();
        break;

      case "desecho":
        content.innerHTML = renderWaste();
        break;

      case "inventario":
        content.innerHTML = renderInventory();
        activateInventory();
        break;

      default:
        content.innerHTML = renderHome();
    }

    activateSearch();

    console.info("QuimiSafe iniciado.");
    console.info("Productos cargados:", products.length);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
