
/* =====================================================
   MAPA
   ===================================================== */

var mapa = L.map('mapa', {
    zoomControl: false
}).setView([43.19, -1.55], 11);


/* =====================================================
   POPUPS POR ENCIMA DE LA INTERFAZ
   ===================================================== */

mapa.getPane('popupPane').style.zIndex = 20000;
mapa.getPane('popupPane').style.pointerEvents = 'auto';


/* =====================================================
   PANELES DE VISUALIZACIÓN
   ===================================================== */

if (!mapa.getPane('limitesMunicipiosPane')) {
    mapa.createPane('limitesMunicipiosPane');
    mapa.getPane('limitesMunicipiosPane').style.zIndex = 350;
}

if (!mapa.getPane('parcelaSeleccionadaPane')) {
    mapa.createPane('parcelaSeleccionadaPane');
    mapa.getPane('parcelaSeleccionadaPane').style.zIndex = 650;
    mapa.getPane('parcelaSeleccionadaPane').style.pointerEvents = 'none';
}


/* =====================================================
   ESTILOS Y SELECCIÓN DE MUNICIPIOS
   ===================================================== */

var limiteMunicipalSeleccionado = null;

var estiloLimitesMunicipios = {
    color: "#123682",
    weight: 2,
    opacity: 0.9,
    fillColor: "#4A90D9",
    fillOpacity: 0.08
};

var estiloLimiteMunicipioSeleccionado = {
    color: "#ff0000",
    weight: 4,
    opacity: 1,
    fillColor: "#ff0000",
    fillOpacity: 0.20
};

function seleccionarLimiteMunicipal(layer) {

    if (limiteMunicipalSeleccionado) {
        limiteMunicipalSeleccionado.setStyle(
            estiloLimitesMunicipios
        );
    }

    limiteMunicipalSeleccionado = layer;

    limiteMunicipalSeleccionado.setStyle(
        estiloLimiteMunicipioSeleccionado
    );
}


/* =====================================================
   MÁSCARA BAZTAN-BIDASOA
   ===================================================== */

var mascaraBaztanBidasoa = null;

async function cargarMascaraBaztanBidasoa() {

    try {

        const respuesta = await fetch(
            "capas/Baztan_Bidasoa.geojson"
        );

        if (!respuesta.ok) {
            throw new Error(
                "No se ha podido cargar Baztan_Bidasoa.geojson"
            );
        }

        const datos = await respuesta.json();

        crearMascaraBaztanBidasoa(datos);

    } catch (error) {

        console.error(
            "Error cargando la zona Baztan-Bidasoa:",
            error
        );

    }
}

function crearMascaraBaztanBidasoa(datos) {

    const capaZona = L.geoJSON(datos);
    const exterior = [[
        [90, -180],
        [90, 180],
        [-90, 180],
        [-90, -180]
    ]];

    const huecos = [];

    datos.features.forEach(function(feature) {

        const geometria = feature.geometry;

        if (!geometria) return;

        if (geometria.type === "Polygon") {

            geometria.coordinates.forEach(function(anillo, indice) {

                if (indice === 0) {
                    huecos.push(
                        anillo.map(function(coordenada) {
                            return [
                                coordenada[1],
                                coordenada[0]
                            ];
                        })
                    );
                }

            });

        }

        if (geometria.type === "MultiPolygon") {

            geometria.coordinates.forEach(function(poligono) {

                poligono.forEach(function(anillo, indice) {

                    if (indice === 0) {
                        huecos.push(
                            anillo.map(function(coordenada) {
                                return [
                                    coordenada[1],
                                    coordenada[0]
                                ];
                            })
                        );
                    }

                });

            });

        }

    });

    const poligonoMascara = [
        exterior[0],
        ...huecos
    ];

    mascaraBaztanBidasoa = L.polygon(
        poligonoMascara,
        {
            stroke: false,
            fillColor: "#000000",
            fillOpacity: 0.45,
            interactive: false
        }
    );

    mascaraBaztanBidasoa.addTo(mapa);
}


/* =====================================================
   MAPAS BASE
   ===================================================== */

var mapaOSM = L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
        attribution: '&copy; OpenStreetMap contributors'
    }
);

var mapaGris = L.tileLayer(
    'https://tms-ign-base.idee.es/1.0.0/IGNBaseGris/{z}/{x}/{-y}.jpeg',
    {
        attribution: '&copy; Instituto Geográfico Nacional (IGN) - CNIG'
    }
);

var mapaCallejeroIGN = L.tileLayer(
    'https://tms-ign-base.idee.es/1.0.0/IGNBaseTodo/{z}/{x}/{-y}.jpeg',
    {
        attribution: '&copy; Instituto Geográfico Nacional (IGN) - CNIG'
    }
);

var mapaSatelite = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
        attribution: 'Tiles &copy; Esri'
    }
);

var mapaRasterIGN = L.tileLayer(
    'https://tms-mapa-raster.ign.es/1.0.0/mapa-raster/{z}/{x}/{-y}.jpeg',
    {
        attribution: '&copy; Instituto Geográfico Nacional (IGN) - CNIG'
    }
);


/* =====================================================
   MAPA BASE INICIAL
   ===================================================== */

mapaGris.addTo(mapa);


/* =====================================================
   CATÁLOGO DE MAPAS BASE
   ===================================================== */

var mapasBase = {
    'Callejero': mapaCallejeroIGN,
    'Callejero gris': mapaGris,
    'OpenStreetMap': mapaOSM,
    'Ortofoto / satélite': mapaSatelite,
    'Mapa con relieve': mapaRasterIGN
};


/* =====================================================
   SELECTOR DE MAPAS BASE
   ===================================================== */

function crearSelectorMapasBase() {

    var contenedor = document.getElementById('mapas-base');

    Object.keys(mapasBase).forEach(function(nombre) {

        var etiqueta = document.createElement('label');
        etiqueta.className = 'opcion-capa';

        var radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'mapa-base';
        radio.value = nombre;

        if (nombre === 'Callejero gris') {
            radio.checked = true;
        }

        radio.addEventListener('change', function() {

            if (!radio.checked) return;

            cambiarMapaBase(mapasBase[nombre]);

        });

        etiqueta.appendChild(radio);
        etiqueta.appendChild(
            document.createTextNode(' ' + nombre)
        );

        contenedor.appendChild(etiqueta);

    });

}

function cambiarMapaBase(nuevoMapa) {

    Object.keys(mapasBase).forEach(function(nombre) {

        var capaBase = mapasBase[nombre];

        if (mapa.hasLayer(capaBase)) {
            mapa.removeLayer(capaBase);
        }

    });

    nuevoMapa.addTo(mapa);

}

crearSelectorMapasBase();


/* =====================================================
   VARIABLES GENERALES
   ===================================================== */

var capasCargadas = {};


/* =====================================================
   ESCALA
   ===================================================== */

function actualizarEscala() {

    var escala = document.getElementById('escala-mapa');
    var zoom = mapa.getZoom();
    var centro = mapa.getCenter();

    var metrosPorPixel =
        40075016.686 *
        Math.cos(centro.lat * Math.PI / 180) /
        Math.pow(2, zoom + 8);

    var ancho = 100;
    var metros = metrosPorPixel * ancho;

    var valor;
    var unidad;

    if (metros >= 1000) {
        valor = metros / 1000;
        unidad = 'km';
    } else {
        valor = metros;
        unidad = 'm';
    }

    valor = Math.round(valor);

    escala.innerHTML =
        '<div style="width:' + ancho + 'px;">' +
            '<span>' + valor + ' ' + unidad + '</span>' +
        '</div>';

}

mapa.on('zoomend moveend', actualizarEscala);
actualizarEscala();


/* =====================================================
   ZOOM
   ===================================================== */

document.getElementById('boton-zoom-mas')
    .addEventListener('click', function() {
        mapa.zoomIn();
    });

document.getElementById('boton-zoom-menos')
    .addEventListener('click', function() {
        mapa.zoomOut();
    });


/* =====================================================
   PANEL
   ===================================================== */

document.getElementById('boton-panel')
    .addEventListener('click', function() {

        var panel = document.getElementById('panel');

        panel.style.display =
            panel.style.display === 'block'
                ? 'none'
                : 'block';

    });


/* =====================================================
   SECCIONES DEL PANEL
   ===================================================== */

document.querySelectorAll('.cabecera-seccion')
    .forEach(function(boton) {

        boton.addEventListener('click', function() {

            var contenido = boton.nextElementSibling;
            var flecha = boton.querySelector('.flecha');

            if (contenido.classList.contains('abierto')) {

                contenido.classList.remove('abierto');
                flecha.textContent = '▶';

            } else {

                contenido.classList.add('abierto');
                flecha.textContent = '▼';

            }

        });

    });


/* =====================================================
   COORDENADAS DEL RATÓN
   ===================================================== */

mapa.on('mousemove', function(evento) {

    var coordenadas =
        document.getElementById('coordenadas-raton');

    coordenadas.textContent =
        'Lat: ' +
        evento.latlng.lat.toFixed(5) +
        ' | Lon: ' +
        evento.latlng.lng.toFixed(5);

});


/* =====================================================
   LEER CAPAS.JSON
   ===================================================== */

fetch('configuracion/capas.json')

    .then(function(respuesta) {

        if (!respuesta.ok) {
            throw new Error(
                'No se ha podido cargar capas.json'
            );
        }

        return respuesta.json();

    })

    .then(function(configuracion) {

        console.log(
            'Configuración cargada:',
            configuracion
        );

        registrarCapasParcelasSituacion(configuracion);

        crearCapasDeRecursos(configuracion);

    })

    .catch(function(error) {

        console.error(error);

        document.getElementById('contenedor-capas').textContent =
            'No se ha podido cargar el catálogo de capas.';

    });


/* =====================================================
   CREAR GRUPOS Y CAPAS
   ===================================================== */


function crearCapasDeRecursos(configuracion) {

    var contenedor =
        document.getElementById('contenedor-capas');

    contenedor.innerHTML = '';

    configuracion.grupos.forEach(function(grupo) {

        var botonGrupo = document.createElement('button');
        botonGrupo.className = 'boton-grupo-capas';
        botonGrupo.textContent = '▶ ' + grupo.nombre;

        var contenidoGrupo = document.createElement('div');
        contenidoGrupo.className = 'contenido-grupo-capas';

        // Identificar las capas de parcelas industriales.
        var capasIndustriales = grupo.capas.filter(function(capa) {
            return Boolean(capa.archivoNaves);
        });

        // Selector para activar todas las parcelas industriales.
        if (capasIndustriales.length > 0) {

            var etiquetaTodas = document.createElement('label');
            etiquetaTodas.className = 'opcion-capa';

            var checkboxTodas = document.createElement('input');
            checkboxTodas.type = 'checkbox';
            checkboxTodas.className = 'selector-todas-industriales';

            checkboxTodas.addEventListener('change', async function() {

                checkboxTodas.disabled = true;

                try {

                    await activarTodasParcelasIndustriales(
                        capasIndustriales,
                        checkboxTodas.checked
                    );

                } catch (error) {

                    console.error(
                        'Error activando las parcelas industriales:',
                        error
                    );

                    checkboxTodas.checked = false;

                } finally {

                    checkboxTodas.disabled = false;

                }

            });

            etiquetaTodas.appendChild(checkboxTodas);
            etiquetaTodas.appendChild(
                document.createTextNode(' Todas las parcelas')
            );

            contenidoGrupo.appendChild(etiquetaTodas);
        }

        // Crear las casillas individuales de las capas.
        grupo.capas.forEach(function(capa) {

            var etiqueta = document.createElement('label');
            etiqueta.className = 'opcion-capa';

            var checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.dataset.archivo = capa.archivo;
            checkbox.dataset.nombre = capa.nombre;

            checkbox.addEventListener('change', function() {

                cambiarEstadoCapa(capa, checkbox);

            });

            etiqueta.appendChild(checkbox);
            etiqueta.appendChild(
                document.createTextNode(' ' + capa.nombre)
            );

            contenidoGrupo.appendChild(etiqueta);

        });

        botonGrupo.addEventListener('click', function() {

            var abierto =
                contenidoGrupo.style.display === 'block';

            contenidoGrupo.style.display =
                abierto ? 'none' : 'block';

            botonGrupo.textContent =
                (abierto ? '▶ ' : '▼ ') + grupo.nombre;

        });

        contenedor.appendChild(botonGrupo);
        contenedor.appendChild(contenidoGrupo);

    });

    crearBuscadorParcelasSituacion(contenedor);

}



/* =====================================================
   BUSCADOR: CREAR INTERFAZ
   ===================================================== */

/* =====================================================
   BUSCADOR: CREAR INTERFAZ
   ===================================================== */

function crearBuscadorParcelasSituacion(contenedor) {

    var buscador = document.createElement('div');

    buscador.id = 'buscador-parcelas-situacion';

    buscador.innerHTML = `

        <button
            type="button"
            id="boton-desplegar-buscador-parcelas"
            class="boton-grupo-capas">
            ▶ Buscador de parcelas
        </button>

        <div
            id="contenido-buscador-parcelas"
            class="contenido-buscador-parcelas">

            <label
                for="selector-situacion-parcela"
                class="etiqueta-buscador-parcelas">
                Situación de la parcela
            </label>

            <select id="selector-situacion-parcela">

                <option value="">
                    Selecciona una situación
                </option>

                <option value="TODAS">
                    Todas las situaciones
                </option>

                <option value="DESUSO">
                    En desuso
                </option>

                <option value="VACIO">
                    Vacío
                </option>

                <option value="ALQUILER">
                    Alquiler
                </option>

                <option value="ABANDONADO">
                    Abandonado
                </option>

                <option value="DESARROLLO">
                    Desarrollo
                </option>

            </select>

            <button
                type="button"
                id="boton-buscar-situacion">
                Buscar parcelas
            </button>

            <div id="resultado-situacion-parcela"></div>

        </div>

    `;

    contenedor.appendChild(buscador);

    var botonBuscador = document.getElementById(
        'boton-desplegar-buscador-parcelas'
    );

    var contenidoBuscador = document.getElementById(
        'contenido-buscador-parcelas'
    );

    botonBuscador.addEventListener('click', function() {

        var abierto =
            contenidoBuscador.style.display === 'block';

        contenidoBuscador.style.display =
            abierto ? 'none' : 'block';

        botonBuscador.textContent =
            abierto
                ? '▶ Buscador de parcelas'
                : '▼ Buscador de parcelas';

    });

    document.getElementById('boton-buscar-situacion')
        .addEventListener('click', buscarParcelasPorSituacion);

}



/* =====================================================
   CAMBIAR ESTADO DE UNA CAPA
===================================================== */

function cambiarEstadoCapa(capa, checkbox) {

    if (checkbox.checked) {

        cargarCapa(capa);

    } else {

        quitarCapa(capa);

    }

    // Sincronizar los selectores generales.
    document.querySelectorAll(
        '.selector-todas-industriales'
    ).forEach(function(selector) {

        var grupoCheckboxes = Array.from(
            document.querySelectorAll(
                '#contenedor-capas input[type="checkbox"][data-archivo]'
            )
        );

        var archivosGrupo = selector.dataset.archivos
            ? JSON.parse(selector.dataset.archivos)
            : [];

        if (archivosGrupo.length > 0) {

            selector.checked = archivosGrupo.every(function(archivo) {

                return grupoCheckboxes.some(function(cb) {
                    return cb.dataset.archivo === archivo && cb.checked;
                });

            });

        }

    });

    actualizarCapasVisibles();

}


/* =====================================================
   ACTIVAR O DESACTIVAR TODAS LAS PARCELAS INDUSTRIALES
===================================================== */

async function activarTodasParcelasIndustriales(capas, activar) {

    var archivos = capas.map(function(capa) {
        return capa.archivo;
    });

    var checkboxes = document.querySelectorAll(
        '#contenedor-capas input[type="checkbox"][data-archivo]'
    );

    if (!activar) {

        // Desmarcar inmediatamente todas las casillas individuales.
        checkboxes.forEach(function(checkbox) {

            if (archivos.includes(checkbox.dataset.archivo)) {
                checkbox.checked = false;
            }

        });

        // Eliminar inmediatamente todas las capas del mapa.
        capas.forEach(function(capa) {
            quitarCapa(capa);
        });

        actualizarCapasVisibles();

        return;
    }

    mostrarCarga();

    try {

        // Marcar todas las casillas individuales.
        checkboxes.forEach(function(checkbox) {

            if (archivos.includes(checkbox.dataset.archivo)) {
                checkbox.checked = true;
            }

        });

        // Cargar todas las capas.
        await Promise.all(
            capas.map(function(capa) {
                return cargarCapa(capa, false);
            })
        );

        // Calcular los límites conjuntos.
        var limitesConjuntos = null;

        capas.forEach(function(capa) {

            var capaLeaflet = capasCargadas[capa.archivo];

            if (!capaLeaflet) return;

            if (!mapa.hasLayer(capaLeaflet)) {
                capaLeaflet.addTo(mapa);
            }

            if (typeof capaLeaflet.getBounds !== 'function') return;

            var limites = capaLeaflet.getBounds();

            if (!limites.isValid()) return;

            if (!limitesConjuntos) {
                limitesConjuntos = L.latLngBounds(limites);
            } else {
                limitesConjuntos.extend(limites);
            }

        });

        if (limitesConjuntos && limitesConjuntos.isValid()) {

            mapa.fitBounds(limitesConjuntos, {
                padding: [40, 40],
                maxZoom: 17
            });

        }

    } catch (error) {

        console.error(
            'Error activando las parcelas industriales:',
            error
        );

        // Desmarcar todas las casillas si falla la carga.
        checkboxes.forEach(function(checkbox) {

            if (archivos.includes(checkbox.dataset.archivo)) {
                checkbox.checked = false;
            }

        });

        capas.forEach(function(capa) {
            quitarCapa(capa);
        });

        throw error;

    } finally {

        ocultarCarga();
        actualizarCapasVisibles();

    }

}


/* =====================================================
   QUITAR CAPA
===================================================== */

function quitarCapa(capa) {

    var capaLeaflet = capasCargadas[capa.archivo];

    if (capaLeaflet && mapa.hasLayer(capaLeaflet)) {

        mapa.removeLayer(capaLeaflet);

    }

    // Restaurar el estilo del límite municipal si corresponde.
    if (
        limiteMunicipalSeleccionado &&
        capa.archivo === 'capas/udalerriak.geojson'
    ) {

        limiteMunicipalSeleccionado.setStyle(
            estiloLimitesMunicipios
        );

        limiteMunicipalSeleccionado = null;

    }

}


/* =====================================================
   ACTUALIZAR CAPAS VISIBLES
===================================================== */

function actualizarCapasVisibles() {

    var lista = document.getElementById('lista-capas-visibles');

    if (!lista) return;

    var checkboxes = document.querySelectorAll(
        '#contenedor-capas input[type="checkbox"]'
    );

    lista.innerHTML = '';

    var numeroCapas = 0;

    checkboxes.forEach(function(checkbox) {

        if (
            checkbox.checked &&
            !checkbox.classList.contains('selector-todas-industriales')
        ) {

            var elemento = document.createElement('li');

            elemento.textContent =
                '👁️ ' + (checkbox.dataset.nombre || 'Capa');

            lista.appendChild(elemento);

            numeroCapas++;

        }

    });

    if (numeroCapas === 0) {

        var elemento = document.createElement('li');

        elemento.textContent = 'Ninguna capa visible';

        lista.appendChild(elemento);

    }

}



/* =====================================================
   ESTILOS DEL POPUP MUNICIPAL
   ===================================================== */

function crearEstilosPopupMunicipal() {

    if (document.getElementById('estilos-popup-municipal')) {
        return;
    }

    var estilos = document.createElement('style');
    estilos.id = 'estilos-popup-municipal';

    estilos.textContent = `

        .leaflet-popup.popup-municipio {
            margin-bottom: 15px;
        }

        .leaflet-popup.popup-municipio .leaflet-popup-content-wrapper {
            padding: 0 !important;
            background: #ffffff;
            border-radius: 6px !important;
            box-shadow: 0 4px 18px rgba(0,0,0,0.22);
            border: 1px solid #d8dee8;
            overflow: hidden;
        }

        .leaflet-popup.popup-municipio .leaflet-popup-content {
            margin: 0 !important;
            width: 380px !important;
            max-width: calc(100vw - 60px) !important;
            font-family: Arial, sans-serif;
        }

        .popup-municipio-cabecera {
            background: #123682;
            padding: 15px 18px;
            color: #ffffff;
        }

        .popup-municipio-titulo {
            font-size: 14px;
            font-weight: bold;
            letter-spacing: 1px;
            color: #ffffff;
        }

        .popup-municipio-datos {
            padding: 12px 18px;
            max-height: 350px;
            overflow-y: auto;
            box-sizing: border-box;
        }

        .popup-municipio-fila {
            display: flex;
            flex-direction: row;
            align-items: baseline;
            flex-wrap: wrap;
            gap: 5px 8px;
            padding: 8px 0;
            border-bottom: 1px solid #e9edf2;
            line-height: 1.4;
        }

        .popup-municipio-fila:last-child {
            border-bottom: none;
        }

        .popup-municipio-campo {
            flex: 0 0 auto;
            font-size: 12px;
            font-weight: bold;
            color: #ff0000;
            white-space: nowrap;
        }

        .popup-municipio-valor {
            flex: 1 1 auto;
            min-width: 0;
            font-size: 13px;
            font-weight: 600;
            color: #123682;
            overflow-wrap: anywhere;
        }

        .leaflet-popup.popup-municipio .leaflet-popup-close-button {
            top: 7px !important;
            right: 9px !important;
            color: #ffffff !important;
            font-size: 21px !important;
            font-weight: normal !important;
            opacity: 0.85;
        }

        .leaflet-popup.popup-municipio .leaflet-popup-close-button:hover {
            color: #ffffff !important;
            opacity: 1;
        }

        .leaflet-popup.popup-municipio .leaflet-popup-tip {
            background: #ffffff;
        }

        @media (max-width: 600px) {

            .leaflet-popup.popup-municipio .leaflet-popup-content {
                width: 310px !important;
                max-width: calc(100vw - 40px) !important;
            }

            .popup-municipio-cabecera {
                padding: 13px 15px;
            }

            .popup-municipio-datos {
                padding: 10px 15px;
            }

        }

    `;

    document.head.appendChild(estilos);

}

crearEstilosPopupMunicipal();


/* =====================================================
   INDICADOR DE CARGA
   ===================================================== */

function mostrarCarga() {
    document.getElementById('indicador-carga').style.display = 'flex';
}

function ocultarCarga() {
    document.getElementById('indicador-carga').style.display = 'none';
}


/* =====================================================
   BUSCADOR DE MUNICIPIOS
   ===================================================== */

var municipiosGeoJSON = null;
var municipioResaltado = null;

function cargarMunicipiosParaBusqueda() {

    fetch('capas/udalerriak.geojson')

        .then(function(respuesta) {

            if (!respuesta.ok) {
                throw new Error(
                    'No se ha podido cargar udalerriak.geojson'
                );
            }

            return respuesta.json();

        })

        .then(function(datos) {

            municipiosGeoJSON = datos;

            console.log(
                'Municipios cargados:',
                municipiosGeoJSON.features.length
            );

        })

        .catch(function(error) {

            console.error('Error cargando municipios:', error);

        });

}


/* =====================================================
   NORMALIZAR TEXTO
   ===================================================== */

function normalizarTexto(texto) {

    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

}


/* =====================================================
   MOSTRAR RESULTADOS MUNICIPIO
   ===================================================== */

function mostrarResultadoMunicipio(contenido) {

    var resultado = document.getElementById('resultado-municipio');

    resultado.innerHTML = contenido;
    resultado.style.display = 'block';

}

function ocultarResultadoMunicipio() {

    var resultado = document.getElementById('resultado-municipio');

    resultado.innerHTML = '';
    resultado.style.display = 'none';

}


/* =====================================================
   BUSCAR MUNICIPIO
   ===================================================== */

function buscarMunicipio() {

    var entrada = document.getElementById('entrada-municipio');

    var textoBuscado = normalizarTexto(entrada.value);

    if (!textoBuscado) {

        ocultarResultadoMunicipio();
        quitarResaltadoMunicipio();

        return;

    }

    if (!municipiosGeoJSON || !municipiosGeoJSON.features) {

        mostrarResultadoMunicipio(
            '<div class="mensaje-resultado-municipio">' +
                'Los municipios todavía se están cargando.' +
            '</div>'
        );

        return;

    }

    var coincidencias = municipiosGeoJSON.features.filter(
        function(feature) {

            if (
                !feature.properties ||
                feature.properties.ENTIDADC === undefined ||
                feature.properties.ENTIDADC === null
            ) {
                return false;
            }

            var nombreMunicipio = normalizarTexto(
                feature.properties.ENTIDADC
            );

            return nombreMunicipio.includes(textoBuscado);

        }
    );

    if (coincidencias.length === 0) {

        mostrarResultadoMunicipio(
            '<div class="mensaje-resultado-municipio">' +
                'Ez da aurkitu herrigunerik / No se ha encontrado ningún municipio.' +
            '</div>'
        );

        quitarResaltadoMunicipio();

        return;

    }

    if (coincidencias.length === 1) {

        seleccionarMunicipio(coincidencias[0]);

        return;

    }

    var resultadoHTML =
        '<span class="titulo-resultados">' +
            'Herrigune aurkituak / Cascos urbanos encontrados:' +
        '</span>';

    coincidencias.forEach(function(feature) {

        resultadoHTML +=
            '<button class="boton-recomendacion-municipio">' +
                escaparHTML(feature.properties.ENTIDADC) +
            '</button>';

    });

    mostrarResultadoMunicipio(resultadoHTML);

    var botones = document.querySelectorAll(
        '.boton-recomendacion-municipio'
    );

    botones.forEach(function(boton, indice) {

        boton.addEventListener('click', function() {
            seleccionarMunicipio(coincidencias[indice]);
        });

    });

}


/* =====================================================
   SELECCIONAR MUNICIPIO
   ===================================================== */

function seleccionarMunicipio(feature) {

    quitarResaltadoMunicipio();

    municipioResaltado = L.geoJSON(
        feature,
        {
            style: {
                color: '#ff0000',
                weight: 4,
                fillColor: '#ff0000',
                fillOpacity: 0.20
            },
            pane: 'limitesMunicipiosPane',
            interactive: false
        }
    ).addTo(mapa);

    var limites = municipioResaltado.getBounds();

    if (limites.isValid()) {
        mapa.fitBounds(
            limites,
            {
                padding: [40, 40],
                maxZoom: 5
            }
        );
    }

    mostrarResultadoMunicipio(
        '<div class="mensaje-resultado-municipio">' +
            '<b>Herrigunea / Casco Urbano:</b> ' +
            escaparHTML(feature.properties.ENTIDADC) +
        '</div>'
    );

}

function quitarResaltadoMunicipio() {

    if (municipioResaltado && mapa.hasLayer(municipioResaltado)) {
        mapa.removeLayer(municipioResaltado);
    }

    municipioResaltado = null;

}


/* =====================================================
   BOTONES BUSCADOR MUNICIPIO
   ===================================================== */

document.getElementById('boton-buscar-municipio')
    .addEventListener('click', buscarMunicipio);

document.getElementById('entrada-municipio')
    .addEventListener('keydown', function(evento) {

        if (evento.key === 'Enter') {
            buscarMunicipio();
        }

    });

document.getElementById('entrada-municipio')
    .addEventListener('input', function() {

        if (!this.value.trim()) {
            ocultarResultadoMunicipio();
            quitarResaltadoMunicipio();
        }

    });

mapa.on('click', function() {
    ocultarResultadoMunicipio();
});

cargarMunicipiosParaBusqueda();
cargarMascaraBaztanBidasoa();


/* =====================================================
   VISOR DE PARCELAS Y NAVES INDUSTRIALES
   ===================================================== */


/* =====================================================
   VARIABLES
   ===================================================== */

var edificiosIndustrialesPorArchivo = {};
var edificiosIndustrialesGeoJSON = null;
var archivoEdificiosActivo = null;

var capaEdificiosSeleccionados = null;
var parcelaSeleccionada = null;
var capaParcelaSeleccionada = null;


/* =====================================================
   PALETA DE COLORES DE LAS NAVES
   ===================================================== */

var coloresNaves = {};

var PALETA_NAVES = [
    "#e6194b", "#3cb44b", "#4363d8", "#f58231",
    "#911eb4", "#42d4f4", "#f032e6", "#bfef45",
    "#fabed4", "#469990", "#dcbeff", "#9A6324",
    "#800000", "#aaffc3", "#000075", "#a9a9a9",
    "#e6beff", "#ffe119", "#008080", "#e6194b",
    "#808000", "#000000", "#ff7f50", "#6495ed"
];


/* =====================================================
   GENERAR COLORES NAVES
   ===================================================== */

function generarColoresNaves() {

    if (!edificiosIndustrialesGeoJSON ||
        !edificiosIndustrialesGeoJSON.features) {
        return;
    }

    var identificadores = [
        ...new Set(
            edificiosIndustrialesGeoJSON.features
                .map(function(feature) {
                    return normalizarID(feature.properties?.ID_N);
                })
                .filter(function(id) {
                    return id !== "";
                })
        )
    ];

    identificadores.sort();

    coloresNaves = {};

    identificadores.forEach(function(id, indice) {
        coloresNaves[id] =
            PALETA_NAVES[indice % PALETA_NAVES.length];
    });

    console.log("Colores asignados a las naves:", coloresNaves);

}

function obtenerColorNave(idNave) {

    var id = normalizarID(idNave);

    return coloresNaves[id] || "#777777";

}


/* =====================================================
   NORMALIZAR IDENTIFICADORES
   ===================================================== */

function normalizarID(valor) {

    if (valor === null || valor === undefined) {
        return "";
    }

    return String(valor).trim();

}


/* =====================================================
   ESCAPAR HTML
   ===================================================== */

function escaparHTML(valor) {

    return String(valor)

        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


/* =====================================================
   CARGAR EDIFICIOS INDUSTRIALES
   ===================================================== */

async function cargarEdificiosIndustriales(archivo) {

    if (!archivo) {
        throw new Error("No se ha indicado el archivo de edificios.");
    }

    if (!edificiosIndustrialesPorArchivo[archivo]) {

        const respuesta = await fetch(archivo);

        if (!respuesta.ok) {
            throw new Error("No se ha podido cargar " + archivo);
        }

        edificiosIndustrialesPorArchivo[archivo] =
            await respuesta.json();

        console.log("Edificios cargados:", archivo);

    }

    archivoEdificiosActivo = archivo;

    edificiosIndustrialesGeoJSON =
        edificiosIndustrialesPorArchivo[archivo];

    generarColoresNaves();

    return edificiosIndustrialesGeoJSON;

}


/* =====================================================
   OBTENER IDENTIFICADORES PARCELA
   ===================================================== */

function obtenerIDParcela(propiedades) {

    return normalizarID(
        propiedades.ID_P ??
        propiedades.ID_CATASTRO ??
        propiedades.IDCATASTRO
    );

}

function obtenerIDCatastral(propiedades) {

    return (
        propiedades.ID_CATASTRO ??
        propiedades.IDCATASTRO ??
        obtenerIDParcela(propiedades)
    );

}


/* =====================================================
   BUSCAR NAVES DE PARCELA
   ===================================================== */

function obtenerNavesDeParcela(idParcela) {

    if (!edificiosIndustrialesGeoJSON ||
        !edificiosIndustrialesGeoJSON.features) {
        return [];
    }

    return edificiosIndustrialesGeoJSON.features.filter(
        function(feature) {

            if (!feature.properties) {
                return false;
            }

            return obtenerIDParcela(feature.properties) ===
                normalizarID(idParcela);

        }
    );

}


/* =====================================================
   CREAR CAMPOS DE INFORMACIÓN
   ===================================================== */

function crearCamposInformacion(propiedades) {

    var html = "";

    var camposExcluidos = [
        "ID_P",
        "ID_N",
        "NOMBRE_NAVE"
    ];

    Object.keys(propiedades).forEach(function(campo) {

        var valor = propiedades[campo];

        if (camposExcluidos.includes(campo.toUpperCase())) {
            return;
        }

        if (
            valor === null ||
            valor === undefined ||
            String(valor).trim() === ""
        ) {
            return;
        }

        if (typeof valor === "object") {
            valor = JSON.stringify(valor);
        }

        html +=
            '<div class="ficha-campo">' +
                '<span class="ficha-etiqueta">' +
                    escaparHTML(campo) +
                '</span>' +
                '<span class="ficha-valor">' +
                    escaparHTML(valor) +
                '</span>' +
            '</div>';

    });

    return html;

}


/* =====================================================
   CREAR DESPLEGABLE DE CADA NAVE
   ===================================================== */

function crearFichaNave(feature, indice) {

    var propiedades = feature.properties || {};

    var idNave = propiedades.ID_N ?? ("NAVE_" + indice);

    var color = obtenerColorNave(idNave);

    var contenido = crearCamposInformacion(propiedades);

    return (
        '<details class="ficha-nave" ' +
            'data-id-nave="' +
                escaparHTML(normalizarID(idNave)) +
            '" ' +
            'style="--color-nave:' + color + ';">' +

            '<summary>' +
                '<span class="ficha-nave-titulo">' +
                    'NAVE ' + indice +
                '</span>' +
                '<span class="ficha-nave-flecha">▼</span>' +
            '</summary>' +

            '<div class="ficha-nave-contenido">' +
                contenido +
            '</div>' +

        '</details>'
    );

}


/* =====================================================
   CREAR FICHA DE PARCELA
   ===================================================== */

function crearFichaParcela(feature, naves) {

    var propiedades = feature.properties || {};

    var idCatastral = obtenerIDCatastral(propiedades);

    var informacionParcela =
        crearCamposInformacion(propiedades);

    var htmlNaves = "";

    if (naves.length === 0) {

        htmlNaves =
            '<p class="ficha-sin-naves">' +
                'No hay naves asociadas a esta parcela.' +
            '</p>';

    } else {

        naves.forEach(function(nave, indice) {
            htmlNaves += crearFichaNave(nave, indice + 1);
        });

    }

    return (
        '<div class="ficha-industrial">' +

            '<div class="ficha-cabecera">' +
                '<div>' +
                    '<div class="ficha-subtitulo">PARCELA</div>' +
                    '<div class="ficha-titulo">' +
                        escaparHTML(idCatastral) +
                    '</div>' +
                '</div>' +
            '</div>' +

            '<div class="ficha-seccion">' +
                '<h3>Información de la parcela</h3>' +
                informacionParcela +
            '</div>' +

            '<div class="ficha-seccion">' +
                '<h3>Naves (' + naves.length + ')</h3>' +
                htmlNaves +
            '</div>' +

        '</div>'
    );

}


/* =====================================================
   ESTILOS DE LA FICHA INDUSTRIAL
   ===================================================== */

function crearEstilosFichaIndustrial() {

    if (document.getElementById("estilos-ficha-industrial")) {
        return;
    }

    var estilos = document.createElement("style");

    estilos.id = "estilos-ficha-industrial";

    estilos.textContent = `

        .ficha-industrial {
            width: 340px;
            max-width: 75vw;
            max-height: 65vh;
            overflow-y: auto;
            background: #fefefe;
            color: #263238;
            font-family: Arial, sans-serif;
            padding: 16px;
            box-sizing: border-box;
        }

        .ficha-cabecera {
            border-bottom: 2px solid #000639;
            padding-bottom: 12px;
            margin-bottom: 12px;
        }

        .ficha-subtitulo {
            font-size: 11px;
            letter-spacing: 1px;
            color: #ff0000;
            font-weight: bold;
        }

        .ficha-titulo {
            font-size: 20px;
            font-weight: bold;
            color: #02013a;
            margin-top: 5px;
            overflow-wrap: anywhere;
        }

        .ficha-seccion {
            margin-bottom: 18px;
        }

        .ficha-seccion h3 {
            font-size: 14px;
            color: #090d41;
            margin: 0 0 10px 0;
            padding-bottom: 6px;
            border-bottom: 1px solid #425a87;
        }

        .ficha-campo {
            display: flex;
            flex-direction: column;
            gap: 3px;
            padding: 6px 0;
            border-bottom: 1px solid #425a87;
            overflow-wrap: anywhere;
        }

        .ficha-etiqueta {
            font-size: 10px;
            color: #ff0000e6;
            font-weight: bold;
            text-transform: uppercase;
        }

        .ficha-valor {
            font-size: 12px;
            color: #263238;
        }

        .ficha-nave {
            background: #ffffff;
            border-left: 6px solid var(--color-nave);
            margin: 10px 0;
            box-shadow: 0 1px 5px rgb(3, 20, 106);
        }

        .ficha-nave summary {
            cursor: pointer;
            list-style: none;
            padding: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 13px;
            font-weight: bold;
            color: #263238;
        }

        .ficha-nave summary::-webkit-details-marker {
            display: none;
        }

        .ficha-nave[open] summary {
            border-bottom: 1px solid #eeeeee;
        }

        .ficha-nave-flecha {
            font-size: 10px;
            color: var(--color-nave);
        }

        .ficha-nave[open] .ficha-nave-flecha {
            transform: rotate(180deg);
        }

        .ficha-nave-contenido {
            padding: 8px 12px 12px 12px;
            border-left: 0;
        }

        .ficha-sin-naves {
            font-size: 12px;
            color: #777777;
        }

        .leaflet-popup-content {
            margin: 0 !important;
        }

        .leaflet-popup-content-wrapper {
            padding: 0 !important;
            border-radius: 8px !important;
            overflow: hidden;
        }

        .leaflet-popup-content-wrapper,
        .leaflet-popup-tip {
            background: #fefeff;
        }

    `;

    document.head.appendChild(estilos);

}


/* =====================================================
   RESALTAR PARCELA SELECCIONADA
   ===================================================== */

function resaltarParcelaEnMapa(feature) {

    if (capaParcelaSeleccionada) {
        mapa.removeLayer(capaParcelaSeleccionada);
        capaParcelaSeleccionada = null;
    }

    capaParcelaSeleccionada = L.geoJSON(
        feature,
        {
            style: {
                color: "#ff0000",
                weight: 4,
                opacity: 1,
                fillColor: "#ff000000",
                fillOpacity: 0.30
            },
            pane: "parcelaSeleccionadaPane",
            interactive: false
        }
    ).addTo(mapa);

    capaParcelaSeleccionada.bringToFront();

}


/* =====================================================
   MOSTRAR NAVES SOBRE EL MAPA
   ===================================================== */

function mostrarNavesEnMapa(naves) {

    if (capaEdificiosSeleccionados) {
        mapa.removeLayer(capaEdificiosSeleccionados);
        capaEdificiosSeleccionados = null;
    }

    if (naves.length === 0) {
        return;
    }

    capaEdificiosSeleccionados = L.geoJSON(
        {
            type: "FeatureCollection",
            features: naves
        },
        {
            style: function(feature) {

                var idNave = feature.properties.ID_N ?? "SIN_ID";
                var color = obtenerColorNave(idNave);

                return {
                    color: color,
                    weight: 2,
                    fillColor: color,
                    fillOpacity: 0.75
                };

            },
            interactive: false,
            pane: "overlayPane"
        }
    ).addTo(mapa);

}


/* =====================================================
   RESALTAR NAVE SELECCIONADA
   ===================================================== */

function resaltarNaveEnMapa(idNave) {

    if (!capaEdificiosSeleccionados) {
        return;
    }

    capaEdificiosSeleccionados.eachLayer(function(layer) {

        var id = normalizarID(
            layer.feature.properties.ID_N ?? "SIN_ID"
        );

        var colorOriginal = obtenerColorNave(id);

        if (id === idNave) {

            layer.setStyle({
                color: "#000000",
                weight: 2.5,
                fillColor: "#ffffa5",
                fillOpacity: 1
            });

            layer.bringToFront();

        } else {

            layer.setStyle({
                color: colorOriginal,
                weight: 2,
                fillColor: colorOriginal,
                fillOpacity: 0.75
            });

        }

    });

}


/* =====================================================
   SELECCIONAR PARCELA INDUSTRIAL
   ===================================================== */

async function seleccionarParcelaIndustrial(feature, layer, archivoNaves) {

    try {

        mostrarCarga();

        var propiedades = feature.properties || {};

        var idParcela = obtenerIDParcela(propiedades);

        if (!idParcela) {

            console.error("La parcela no tiene ID_P.");

            ocultarCarga();

            return;

        }

        await cargarEdificiosIndustriales(archivoNaves);

        var naves = obtenerNavesDeParcela(idParcela);

        parcelaSeleccionada = feature;

        resaltarParcelaEnMapa(feature);

        mostrarNavesEnMapa(naves);

        crearEstilosFichaIndustrial();

        var identificador = obtenerIDCatastral(propiedades);
        var contenido = crearFichaParcela(feature, naves);

        var limitesParcela = layer.getBounds();
        var centroParcela = limitesParcela.getCenter();

        var popupParcela = L.popup({

            maxWidth: 360,
            maxHeight: 500,
            closeButton: true,
            autoPan: false,
            offset: [0, -40],
            className: 'popup-parcela-industrial',
            autoPanPadding: [40, 40]

        })
        .setLatLng(centroParcela)
        .setContent(contenido);

        popupParcela.openOn(mapa);

        requestAnimationFrame(function() {

            var elementoPopup = popupParcela.getElement();

            if (!elementoPopup) return;

            var alturaPopup = elementoPopup.offsetHeight;
            var desplazamientoVertical = alturaPopup / 2;

            mapa.panTo(
                mapa.unproject(
                    mapa.project(centroParcela, mapa.getZoom())
                        .subtract([0, desplazamientoVertical]),
                    mapa.getZoom()
                ),
                {
                    animate: true,
                    duration: 0.5
                }
            );

        });

        var fichasNaves = document.querySelectorAll(".ficha-nave");

        fichasNaves.forEach(function(ficha) {

            ficha.addEventListener("toggle", function() {

                if (ficha.open) {

                    var idNave = ficha.dataset.idNave;
                    resaltarNaveEnMapa(idNave);

                } else {

                    resaltarNaveEnMapa(null);

                }

            });

        });

        ocultarCarga();

    } catch (error) {

        console.error("Error mostrando parcela y naves:", error);

        ocultarCarga();

        alert("No se ha podido mostrar la información de la parcela.");

    }

}


/* =====================================================
   CARGAR CAPAS GEOJSON
   ===================================================== */

/* =====================================================
   CARGAR CAPAS GEOJSON
   ===================================================== */

async function cargarCapa(capa, ajustarMapa) {

    if (ajustarMapa === undefined) {
        ajustarMapa = true;
    }

    var esCapaParcelas = Boolean(capa.archivoNaves);

    var esCapaMunicipios =
        capa.archivo === "capas/udalerriak.geojson";

    // Si la capa ya está cargada, volver a mostrarla.
    if (capasCargadas[capa.archivo]) {

        capasCargadas[capa.archivo].addTo(mapa);

        var boundsExistentes =
            capasCargadas[capa.archivo].getBounds();

        if (ajustarMapa && boundsExistentes.isValid()) {

            mapa.fitBounds(
                boundsExistentes,
                {
                    padding: [40, 40],
                    maxZoom: 17
                }
            );

        }

        return capasCargadas[capa.archivo];

    }

    mostrarCarga();

    try {

        var respuesta = await fetch(capa.archivo);

        if (!respuesta.ok) {

            throw new Error(
                "No se ha encontrado: " + capa.archivo
            );

        }

        var datos = await respuesta.json();

        var opcionesGeoJSON = {

            // Atribución de las capas procedentes de IDENA.
            attribution: capa.atribucion || "",

            style: function() {

                if (esCapaMunicipios) {
                    return estiloLimitesMunicipios;
                }

                return {
                    color: "#123682",
                    weight: 2,
                    fillColor: "#4a8fd953",
                    fillOpacity: 0.35
                };

            },

            pane: esCapaMunicipios
                ? "limitesMunicipiosPane"
                : "overlayPane",

            onEachFeature: function(feature, layer) {

                if (esCapaParcelas) {

                    layer.on("click", function(evento) {

                        L.DomEvent.stopPropagation(evento);

                        seleccionarParcelaIndustrial(
                            feature,
                            layer,
                            capa.archivoNaves
                        );

                    });

                } else if (esCapaMunicipios) {

                    if (feature.properties) {

                        layer.bindPopup(
                            crearPopup(feature.properties),
                            {
                                className: 'popup-municipio',
                                maxWidth: 350,
                                closeButton: true,
                                autoPan: false,
                                autoPanPadding: [40, 40]
                            }
                        );

                    }


                layer.on("click", function(evento) {

                    L.DomEvent.stopPropagation(evento);

                    // 1. Resaltar el municipio seleccionado.
                    seleccionarLimiteMunicipal(layer);

                    // 2. Obtener los límites geográficos del municipio.
                    var limites = layer.getBounds();

                    // Comprobar que los límites son válidos.
                    if (!limites.isValid()) {
                        return;
                    }

                    // 3. Obtener el centro del municipio.
                    var centroMunicipio = limites.getCenter();

                    // 4. Centrar y acercar el mapa al municipio.
                    mapa.flyToBounds(limites, {
                        padding: [80, 80],
                        maxZoom: 13,
                        duration: 1
                    });

                    // 5. Abrir el popup en el centro del municipio.
                    var popup = layer.getPopup();

                    if (popup) {

                        popup
                            .setLatLng(centroMunicipio)
                            .openOn(mapa);

                    }

                });


                } else if (feature.properties) {

                    layer.bindPopup(
                        crearPopup(feature.properties)
                    );

                }

            }

        };

        var capaLeaflet = L.geoJSON(datos, opcionesGeoJSON);

        capasCargadas[capa.archivo] = capaLeaflet;

        capaLeaflet.addTo(mapa);

        // Ajustar el mapa solo cuando se solicita.
        if (esCapaParcelas && ajustarMapa) {

            var limites = capaLeaflet.getBounds();

            if (limites.isValid()) {

                mapa.fitBounds(
                    limites,
                    {
                        padding: [40, 40],
                        maxZoom: 17
                    }
                );

            }

        }

        // Cargar las naves asociadas a la capa.
        if (esCapaParcelas) {

            cargarEdificiosIndustriales(capa.archivoNaves)
                .catch(function(error) {

                    console.error(
                        "Error cargando edificios:",
                        error
                    );

                });

        }

        return capaLeaflet;

    }  catch (error) {

    console.error("ERROR AL CARGAR LA CAPA");
    console.error("Nombre:", capa.nombre);
    console.error("Archivo:", capa.archivo);
    console.error("Error concreto:", error);

    alert(
        "No se ha podido cargar la capa: " +
        capa.nombre +
        "\n\nArchivo: " + capa.archivo +
        "\n\nMotivo: " + error.message
    );

    return null;

    } finally {

        ocultarCarga();

    }

}


/* =====================================================
   CREAR POPUP DE INFORMACIÓN
   ===================================================== */

function crearPopup(propiedades) {

    if (!propiedades) {
        return "<div>Sin información disponible</div>";
    }

    var titulo =
        propiedades.ENTIDADC ||
        propiedades.NOMBRE ||
        propiedades.nombre ||
        "Información del municipio";

    var html = `
        <div class="popup-municipio">

            <div class="popup-municipio-cabecera">
                <div class="popup-municipio-titulo">
                    ${escaparHTML(titulo)}
                </div>
            </div>

            <div class="popup-municipio-datos">
    `;

    Object.keys(propiedades).forEach(function(campo) {

        var valor = propiedades[campo];

        if (
            valor === null ||
            valor === undefined ||
            valor === ""
        ) {
            return;
        }

        if (campo === "ENTIDADC") {
            return;
        }

        if (typeof valor === "object") {
            valor = JSON.stringify(valor);
        }

        html += `
            <div class="popup-municipio-fila">

                <span class="popup-municipio-campo">
                    ${escaparHTML(campo)}
                </span>

                <span class="popup-municipio-valor">
                    ${escaparHTML(valor)}
                </span>

            </div>
        `;

    });

    html += `
            </div>
        </div>
    `;

    return html;
}


/* =====================================================
   CERRAR NAVES Y PARCELA AL CERRAR FICHA
   ===================================================== */

mapa.on("popupclose", function() {

    if (capaEdificiosSeleccionados) {

        mapa.removeLayer(capaEdificiosSeleccionados);

        capaEdificiosSeleccionados = null;

    }

    if (capaParcelaSeleccionada) {

        mapa.removeLayer(capaParcelaSeleccionada);

        capaParcelaSeleccionada = null;

    }

    parcelaSeleccionada = null;

});

crearEstilosFichaIndustrial();

console.log("Sistema de parcelas y naves industriales preparado.");


/* =====================================================
   BUSCADOR DE PARCELAS POR SITUACIÓN
   ===================================================== */


/* =====================================================
   VARIABLES DEL BUSCADOR
   ===================================================== */

var capasParcelasSituacion = [];

var cacheParcelasSituacion = {};

var parcelaResaltadaPorBusqueda = null;

var popupParcelaSituacionActivo = null;


/* =====================================================
   1. REGISTRAR CAPAS BUSCABLES
   ===================================================== */

function registrarCapasParcelasSituacion(configuracion) {

    capasParcelasSituacion = [];

    configuracion.grupos.forEach(function(grupo) {

        grupo.capas.forEach(function(capa) {

            if (capa.buscarSituacion === true) {

                capasParcelasSituacion.push({

                    nombre: capa.nombre,

                    archivo: capa.archivo

                });

            }

        });

    });

    console.log(
        "Capas registradas para buscar parcelas:",
        capasParcelasSituacion
    );

}


/* =====================================================
   2. NORMALIZAR SITUACIÓN
   ===================================================== */

function normalizarSituacion(valor) {

    if (
        valor === null ||
        valor === undefined
    ) {

        return "";

    }

    return String(valor)

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .toUpperCase()

        .trim();

}


/* =====================================================
   3. COMPROBAR COINCIDENCIA DE SITUACIÓN
   ===================================================== */

function coincideSituacion(valorGeoJSON, situacionBuscada) {

    var valor = normalizarSituacion(valorGeoJSON);

    /*
       VACIO:
       Acepta:
       - "VACIO"
       - "VACÍO"
       - ""
       - null
       - undefined
       - "   "
       - campo inexistente
       - cualquier texto que contenga VACIO
    */

    if (situacionBuscada === "VACIO") {

        return (
            valor.includes("VACIO")
        );

    }


    /*
       DESUSO:
       Acepta:
       - DESUSO
       - EN DESUSO
       - PARCELA EN DESUSO
       - Cualquier texto que contenga DESUSO
    */

    if (situacionBuscada === "DESUSO") {

        return valor.includes("DESUSO");

    }


    /*
       ALQUILER:
       Acepta:
       - ALQUILER
       - EN ALQUILER
       - PARCELA EN ALQUILER
       - Cualquier texto que contenga ALQUILER
    */

    if (situacionBuscada === "ALQUILER") {

        return valor.includes("ALQUILER");

    }
        // ABANDONADO.
    if (situacionBuscada === "ABANDONADO") {

        return valor.includes("ABANDONADO");

    }
     // DESARROLLO.
    if (situacionBuscada === "DESARROLLO") {

        return valor.includes("DESARROLLO");

    }

    


    return false;

}


/* =====================================================
   4. CARGAR GEOJSON CON CACHÉ
   ===================================================== */

async function obtenerGeoJSONParcelasSituacion(archivo) {

    if (
        Object.prototype.hasOwnProperty.call(
            cacheParcelasSituacion,
            archivo
        )
    ) {

        return cacheParcelasSituacion[archivo];

    }

    var respuesta = await fetch(archivo);

    if (!respuesta.ok) {

        throw new Error(
            "No se ha podido cargar " + archivo
        );

    }

    var datos = await respuesta.json();

    cacheParcelasSituacion[archivo] = datos;

    return datos;

}


/* =====================================================
   5. BUSCAR PARCELAS POR SITUACIÓN
   ===================================================== */

/* =====================================================
   5. BUSCAR PARCELAS POR SITUACIÓN
   ===================================================== */

async function buscarParcelasPorSituacion() {

    var selector = document.getElementById(
        "selector-situacion-parcela"
    );

    var contenedor = document.getElementById(
        "resultado-situacion-parcela"
    );

    var situacionBuscada = selector.value;

    if (!situacionBuscada) {

        contenedor.style.display = "block";

        contenedor.textContent =
            "Selecciona primero una situación.";

        return;

    }

    if (capasParcelasSituacion.length === 0) {

        contenedor.style.display = "block";

        contenedor.textContent =
            "No hay capas registradas para la búsqueda.";

        return;

    }

    contenedor.style.display = "block";

    contenedor.textContent =
        "Buscando parcelas...";

    var resultados = [];

    /*
       SITUACIONES INCLUIDAS EN LA OPCIÓN TODAS.

       Se excluyen EN USO, valores vacíos, nulos,
       inexistentes y cualquier otra situación.
    */

    var situacionesPermitidas = [
        "DESUSO",
        "VACIO",
        "ALQUILER",
        "ABANDONADO",
        "DESARROLLO"
    ];

    try {

        for (const capa of capasParcelasSituacion) {

            var datos =
                await obtenerGeoJSONParcelasSituacion(
                    capa.archivo
                );

            if (
                !datos ||
                !Array.isArray(datos.features)
            ) {

                continue;

            }

            datos.features.forEach(function(feature) {

                var propiedades =
                    feature.properties || {};

                var situacion = propiedades.SITUACION;

                /*
                   TODAS LAS SITUACIONES:

                   Incluir únicamente:
                   - DESUSO
                   - VACIO
                   - ALQUILER
                   - ABANDONADO
                   - DESARROLLO

                   Excluir cualquier otro valor.
                */

                if (situacionBuscada === "TODAS") {

                    var situacionNormalizada =
                        normalizarSituacion(situacion);

                    var incluida =
                        situacionesPermitidas.some(
                            function(situacionPermitida) {

                                return situacionNormalizada.includes(
                                    situacionPermitida
                                );

                            }
                        );

                    if (!incluida) {
                        return;
                    }

                    resultados.push({

                        feature: feature,

                        nombreCapa: capa.nombre,

                        archivo: capa.archivo

                    });

                    return;

                }

                /*
                   BÚSQUEDA POR SITUACIÓN ESPECÍFICA.
                */

                if (
                    coincideSituacion(
                        situacion,
                        situacionBuscada
                    )
                ) {

                    resultados.push({

                        feature: feature,

                        nombreCapa: capa.nombre,

                        archivo: capa.archivo

                    });

                }

            });

        }

        mostrarResultadosParcelasSituacion(
            resultados,
            situacionBuscada
        );

    } catch (error) {

        console.error(
            "Error buscando parcelas:",
            error
        );

        contenedor.style.display = "block";

        contenedor.textContent =
            "Ha ocurrido un error al cargar las parcelas. Consulta la consola.";

    }

}



/* =====================================================
   6. MOSTRAR RESULTADOS
   ===================================================== */

/* =====================================================
   6. MOSTRAR RESULTADOS
   ===================================================== */

function mostrarResultadosParcelasSituacion(
    resultados,
    situacionBuscada
) {

    var contenedor = document.getElementById(
        "resultado-situacion-parcela"
    );

    contenedor.innerHTML = "";

    contenedor.style.display = "block";

    if (resultados.length === 0) {

        contenedor.textContent =
            "No se han encontrado parcelas con esta situación.";

        return;

    }

    var titulo = document.createElement("div");

    titulo.className =
        "mensaje-busqueda-parcelas";

    var nombreSituacion = {

        "TODAS": "TODAS LAS SITUACIONES",

        "DESUSO": "EN DESUSO",

        "VACIO": "VACÍO O SIN VALOR",

        "ALQUILER": "ALQUILER",

        "ABANDONADO": "ABANDONADO",
        
        "DESARROLLO": "DESARROLLO"

    };

    titulo.textContent =
        "Parcelas encontradas (" +
        nombreSituacion[situacionBuscada] +
        "): " +
        resultados.length;

    contenedor.appendChild(titulo);

    resultados.forEach(function(item, indice) {

        var boton = document.createElement("button");

        boton.type = "button";

        boton.className =
            "resultado-parcela-situacion";

        var propiedades =
            item.feature.properties || {};

        var identificador =
            propiedades.ID_CATASTRO ??
            propiedades.IDCATASTRO ??
            propiedades.ID_P ??
            ("Parcela " + (indice + 1));

        boton.textContent =
            item.nombreCapa +
            " — " +
            identificador;

        boton.addEventListener("click", function() {

            seleccionarResultadoSituacion(item);

        });

        contenedor.appendChild(boton);

    });

}

/* =====================================================
   7. FICHA DE PARCELA DEL BUSCADOR
   ===================================================== */

function crearFichaParcelaBuscador(feature) {

    var propiedades = feature.properties || {};

    var identificador = obtenerIDCatastral(propiedades);

    return (

        '<div class="ficha-industrial">' +

            '<div class="ficha-cabecera">' +

                '<div>' +

                    '<div class="ficha-subtitulo">' +
                        'PARCELA' +
                    '</div>' +

                    '<div class="ficha-titulo">' +
                        escaparHTML(identificador) +
                    '</div>' +

                '</div>' +

            '</div>' +

            '<div class="ficha-seccion">' +

                '<h3>Información de la parcela</h3>' +

                crearCamposInformacion(propiedades) +

            '</div>' +

        '</div>'

    );

}


/* =====================================================
   8. SELECCIONAR PARCELA DEL RESULTADO
   ===================================================== */

function seleccionarResultadoSituacion(item) {

    var feature = item.feature;

    if (!feature || !feature.geometry) {

        console.error(
            "La parcela seleccionada no tiene geometría."
        );

        return;

    }

    // Cerrar popup anterior del buscador.

    if (popupParcelaSituacionActivo) {

        mapa.closePopup(
            popupParcelaSituacionActivo
        );

        popupParcelaSituacionActivo = null;

    }

    // Eliminar resaltado anterior.

    if (
        parcelaResaltadaPorBusqueda &&
        mapa.hasLayer(parcelaResaltadaPorBusqueda)
    ) {

        mapa.removeLayer(
            parcelaResaltadaPorBusqueda
        );

    }

    parcelaResaltadaPorBusqueda = null;

    // Resaltar la nueva parcela.

    parcelaResaltadaPorBusqueda = L.geoJSON(

        feature,

        {

            style: {

                color: "#ff0000",

                weight: 4,

                opacity: 1,

                fillColor: "#ff0000",

                fillOpacity: 0.25

            },

            pane: "parcelaSeleccionadaPane",

            interactive: false

        }

    ).addTo(mapa);

    var limites =
        parcelaResaltadaPorBusqueda.getBounds();

    if (!limites.isValid()) {

        console.error(
            "No se han podido calcular los límites de la parcela."
        );

        return;

    }

    // Centrar mapa.

    mapa.fitBounds(

        limites,

        {

            padding: [60, 60],

            maxZoom: 17

        }

    );

    crearEstilosFichaIndustrial();

    var contenido =
        crearFichaParcelaBuscador(feature);

    var centro =
        limites.getCenter();

    popupParcelaSituacionActivo = L.popup({

        maxWidth: 360,

        closeButton: true,

        autoPan: true,

        className: "popup-parcela-industrial"

    })

    .setLatLng(centro)

    .setContent(contenido)

    .openOn(mapa);

    console.log(
        "Parcela seleccionada desde el buscador:",
        item.nombreCapa,
        feature.properties
    );

}


/* =====================================================
   9. LIMPIAR RESALTADO AL CERRAR POPUP DEL BUSCADOR
   ===================================================== */

mapa.on("popupclose", function(evento) {

    if (
        popupParcelaSituacionActivo &&
        evento.popup === popupParcelaSituacionActivo
    ) {

        if (
            parcelaResaltadaPorBusqueda &&
            mapa.hasLayer(parcelaResaltadaPorBusqueda)
        ) {

            mapa.removeLayer(
                parcelaResaltadaPorBusqueda
            );

        }

        parcelaResaltadaPorBusqueda = null;

        popupParcelaSituacionActivo = null;

    }

});


/* =====================================================
   10. FINALIZAR BUSCADOR
   ===================================================== */

console.log(
    "Buscador de parcelas por situación preparado correctamente."
);




