/**
 * Spanish texts of the static pages. Each key matches a `data-i18n` (content)
 * or `data-i18n-attr` (attribute) mark in the English HTML; values may contain
 * HTML and the `{{root}}` placeholder. tests/unit/i18n.test.ts checks that no
 * key is missing or left unused.
 */
const es: Readonly<Record<string, string>> = {
  /* Header and footer -------------------------------------------------- */
  'nav.skip': 'Saltar al contenido',
  'nav.main': 'Principal',
  'nav.home': 'Inicio',
  'nav.table': 'Tabla',
  'nav.about': 'Acerca de',
  'nav.language': 'Idioma',
  'nav.open': 'Abrir menú',

  'footer.about':
    'Sitio complementario de la revisión sistemática “Applying the ethics of AI: a systematic review of tools for developing and assessing AI-based systems”, <i>Artificial Intelligence Review</i> 57, 110 (2024).',
  'footer.nav': 'Pie de página',
  'footer.explore': 'Explorar',
  'footer.typology': 'Tipología',
  'footer.howTo': 'Cómo usarla',
  'footer.table': 'Tabla de herramientas',
  'footer.team': 'Sobre el equipo',
  'footer.resources': 'Recursos',
  'footer.article': 'Leer el artículo',
  'footer.cite': 'Citar el artículo',
  'footer.csv': 'Descargar los datos (CSV)',
  'footer.code': 'Código fuente en GitHub',
  'footer.legal':
    'Copyright © <span data-copyright-years>2023</span> Carlos Bolaños &amp; Ricardo Ortega. Datos: Apéndice A de Ortega-Bolaños et al. (2024).',

  /* Home --------------------------------------------------------------- */
  'home.title': 'Ethical Tools 4 AI · Herramientas para una IA responsable',
  'home.description':
    'Tipología interactiva de 352 herramientas y recursos para desarrollar una IA responsable, ética y confiable, organizada por etapa del ciclo de vida de la IA y principio ético. Sitio complementario de Ortega-Bolaños et al. (2024), Artificial Intelligence Review.',
  'home.ogTitle': 'Herramientas para desarrollar una IA responsable, ética y confiable',
  'home.ogDescription':
    'Tipología interactiva de 352 herramientas para una IA responsable por etapa del ciclo de vida y principio ético (Artificial Intelligence Review, 2024).',

  'hero.line1': 'Herramientas para desarrollar',
  'hero.line2': `
              <span>una IA</span>
              <span class="words" data-words aria-hidden="true">
                <span class="word">responsable</span>
                <span class="word">ética</span>
                <span class="word">confiable</span>
              </span>
              <span class="sr-only">responsable, ética y confiable</span>
            `,
  'hero.p1':
    'El uso de sistemas basados en Inteligencia Artificial (IA) es cada vez más común en nuestra sociedad. Los algoritmos de Machine Learning y Deep Learning están presentes desde aplicaciones de entretenimiento hasta software de apoyo en el sector de la salud. Sin embargo, la implementación de esta tecnología emergente trae consigo riesgos e implicaciones sociales y éticas. Sin un desarrollo ético o responsable de los sistemas, esta tecnología puede vulnerar la autonomía, la privacidad o la equidad de las personas, e incluso afectar los derechos humanos.',
  'hero.p2':
    'Teniendo en cuenta los enfoques para el desarrollo responsable y la gobernanza de la IA (principios éticos, lineamientos, herramientas técnicas, entre otros) y las limitaciones del personal más técnico para llevarlos a la práctica, presentamos un diagrama con diferentes tipologías en el que se distinguen las etapas del ciclo de vida de la IA, los principios éticos de alto nivel y las herramientas que pueden ayudar a cumplirlos (recursos técnicos y abstractos), así como otra información relevante (nivel de desarrollo, tarea, lenguaje). Nuestra investigación se basó en una revisión sistemática en la que encontramos <strong><span data-stat="tools">352</span> recursos o herramientas</strong> que esperamos sean útiles para el desarrollo responsable de la IA, tanto para desarrolladores como para líderes y tomadores de decisiones.',
  'hero.see': 'Ver la tipología',
  'hero.howTo': 'Cómo usarla',
  'hero.cite': 'Cómo citar',

  'facts.label': 'La revisión en cifras',
  'facts.tools': 'Herramientas y recursos',
  'facts.stages': 'Etapas del ciclo de vida',
  'facts.principles': 'Principios y gobernanza',
  'facts.years': 'Años cubiertos',
  'facts.source':
    'Revisión sistemática publicada en <a href="https://doi.org/10.1007/s10462-024-10740-3" rel="noopener"><i>Artificial Intelligence Review</i></a> (2024), de acceso abierto.',

  'howto.title': 'Cómo usarla',
  'howto.lead':
    'El diagrama cruza las etapas del ciclo de vida de la IA con los principios éticos de alto nivel. Ubica la etapa de tu proyecto, elige el principio que quieres garantizar y abre las herramientas que pueden ayudarte. Este es un ejemplo, paso a paso.',
  'howto.caseLabel': 'Ejemplo',
  'howto.case':
    'Tu equipo entrenó un modelo que califica solicitudes de crédito. Antes de desplegarlo, quiere asegurarse de que no trate de forma injusta a ningún grupo de solicitantes.',
  'howto.inExample': 'En el ejemplo',
  'howto.s1.title': 'Ubica la etapa de tu proyecto',
  'howto.s1.text':
    'Cada sección del círculo es una etapa del ciclo de vida de la IA, en el sentido de las agujas del reloj desde arriba: comprensión del negocio y del problema, planificación y diseño, datos, configuración y entrenamiento del modelo, evaluación del desempeño, y despliegue y monitoreo.',
  'howto.s1.example':
    'El modelo ya está entrenado y en pruebas: la etapa es <b>Evaluación del desempeño</b>, la sección inferior izquierda.',
  'howto.s2.title': 'Elige el principio que quieres garantizar',
  'howto.s2.text':
    'Cada anillo es un principio, de Explicabilidad (anillo exterior) a Autonomía. Gobernanza, en el centro, reúne herramientas que aplican a todo el ciclo de vida. Las etiquetas de arriba nombran los anillos.',
  'howto.s2.example': 'Tratar con equidad a todos los solicitantes es un asunto de <b>Justicia</b>, el segundo anillo.',
  'howto.s3.title': 'Abre una herramienta',
  'howto.s3.text':
    'Haz clic en el área donde se cruzan la sección y el anillo para ver sus herramientas, y luego en un punto o un nombre para leer su tarjeta. Fija hasta cuatro tarjetas para compararlas bajo el diagrama y acerca la vista para ver mejor los puntos.',
  'howto.s3.example':
    'Justicia × Evaluación del desempeño reúne 58 herramientas, como <b>Fairlearn (#116)</b>, una biblioteca de Python de código abierto para evaluar y mejorar la equidad de los modelos.',
  'howto.note':
    'Usar una o varias herramientas no garantiza por sí solo una IA responsable: reflexiona, en cada etapa, sobre qué principios importan más en tu contexto.',
  'howto.try': 'Probar este ejemplo',

  'typology.title': 'Tipología',
  'typology.lead': 'Elige una etapa y un principio, o haz clic en un área del diagrama, y luego abre una herramienta.',
  'typology.noscript':
    'El diagrama interactivo necesita JavaScript. Aun así, puedes <a href="all-tools.html">explorar la tabla de herramientas</a>.',

  'zoom.group': 'Zoom',
  'zoom.out': 'Alejar',
  'zoom.in': 'Acercar',
  'zoom.reset': 'Restablecer la vista',
  'zoom.fullscreen': 'Pantalla completa',
  'zoom.hint': 'Ctrl + rueda o pellizca para hacer zoom · arrastra para moverte',

  'panel.label': 'Filtros y herramientas',
  'panel.filters': 'Filtrar la tipología',
  'panel.stage': 'Etapa',
  'panel.principle': 'Principio',
  'panel.search': 'Buscar',
  'panel.searchPlaceholder': 'Nombre o ID',
  'panel.range': 'Rango de IDs',
  'panel.showAll': 'Ver todas',
  'panel.clear': 'Limpiar',
  'panel.back': '← Volver a la lista',

  'pins.title': 'Tarjetas fijadas',
  'pins.countEmpty': '(0 de 4)',
  'pins.clear': 'Quitar todas',
  'pins.empty':
    'Fija hasta cuatro herramientas para ver aquí sus tarjetas una al lado de otra: abre una herramienta y pulsa <b>Fijar</b> en su tarjeta.',

  'legend.title': 'Cómo leer la tipología',
  'legend.lead': 'Definiciones del artículo; los principios siguen el marco unificado para la IA de Floridi y Cowls.',

  'cite.title': 'Cómo citar',
  'cite.lead': 'Si el diagrama y las tipologías te resultaron útiles, puedes apoyarnos citando el artículo.',
  'cite.format': 'Formato de la cita',
  'cite.copy': 'Copiar',
  'cite.read': 'Leer el artículo (acceso abierto)',
  'cite.csv': 'Descargar los datos (CSV)',

  /* Table -------------------------------------------------------------- */
  'table.pageTitle': 'Todas las herramientas · Ethical Tools 4 AI',
  'table.description':
    'Tabla de las 352 herramientas y recursos para una IA responsable identificados en la revisión sistemática: etapa del ciclo de vida, principio ético, tarea, nivel de desarrollo, sector, tipo, lenguaje, año, autores y enlaces.',
  'table.ogDescription': 'Tabla de 352 herramientas para una IA responsable (Artificial Intelligence Review, 2024).',
  'table.kicker': 'Apéndice A del artículo',
  'table.title': 'Todas las herramientas',
  'table.lead':
    'Las <span data-stat="tools">352</span> herramientas y recursos encontrados en la revisión sistemática. Búscalos, fíltralos y ordénalos, y abre una herramienta para leer su tarjeta.',
  'table.filters': 'Filtrar las herramientas',
  'table.search': 'Buscar',
  'table.searchPlaceholder': 'Nombre, autor, tipo o ID',
  'table.sortBy': 'Ordenar por',
  'table.more': 'Más filtros',
  'table.columns': 'Columnas',
  'table.essential': 'Columnas esenciales',
  'table.allColumns': 'Todas las columnas',
  'table.csv': 'Descargar CSV',
  'table.caption':
    'Herramientas y recursos para una IA responsable. Las columnas ordenables tienen botones en sus encabezados.',
  'table.colId': 'ID',
  'table.colName': 'Nombre',
  'table.colPairs': 'Etapa · principio',
  'table.colAssociated': 'Principios asociados',
  'table.colTask': 'Tarea',
  'table.colLevel': 'Nivel',
  'table.colSector': 'Sector',
  'table.colType': 'Tipo',
  'table.colLanguage': 'Lenguaje',
  'table.colYear': 'Año',
  'table.colUrl': 'DOI / URL',
  'table.colAuthors': 'Autores / propietarios',
  'table.colLinks': 'Otros enlaces',
  'table.emptyText': 'Ninguna herramienta coincide con estos filtros.',
  'table.clearAll': 'Limpiar filtros',
  'table.noscript':
    'Esta tabla necesita JavaScript. Aun así, puedes <a href="{{root}}csv/final_resources_v2.csv">descargar los datos (CSV)</a>.',

  /* About -------------------------------------------------------------- */
  'about.pageTitle': 'Acerca de · Ethical Tools 4 AI',
  'about.description':
    'El equipo detrás de la tipología de herramientas para una IA responsable: investigadores de la Universidad Autónoma de Manizales, la Universidad Adolfo Ibáñez y la Universidad Nacional de Colombia.',
  'about.ogDescription': 'El equipo detrás de la tipología de herramientas para una IA responsable.',
  'about.kicker': 'Acerca del proyecto',
  'about.title': 'Equipo',
  'about.lead':
    'El trabajo fue realizado por investigadores de la Universidad Autónoma de Manizales - UAM (Manizales, Colombia), la Universidad Adolfo Ibáñez - UAI (Santiago, Chile) y la Universidad Nacional de Colombia - UNAL Sede Manizales (Manizales, Colombia).',
  'about.members': 'Integrantes',
  'about.role.joshua': 'Ingeniero biomédico&nbsp;· Científico de datos',
  'about.role.ricardo': 'Ingeniero biomédico&nbsp;· Desarrollador backend',
  'about.role.csStudent': 'Estudiante de Ciencias de la Computación',
  'about.role.mariana': 'Ingeniera civil en computación&nbsp;· M.Sc. en Ciencia de Datos',
  'about.role.reinel':
    'Ph.D. en Ciencias de la Computación&nbsp;· M.Sc. en Ingeniería&nbsp;· Ingeniero de Sistemas y Computación&nbsp;· Ingeniero Electrónico',
  'about.role.gonzalo':
    'Ph.D. en Aprendizaje Automático&nbsp;· M.Sc. en Ingeniería Eléctrica&nbsp;· Ingeniero Eléctrico',
  'about.linkedinOf': 'LinkedIn de',
  'about.githubOf': 'GitHub de',
  'about.projectTitle': 'El proyecto',
  'about.project':
    'Esta investigación hace parte del <a href="https://bioaiteam.github.io/" rel="noopener">“Bioinformatics and Artificial Intelligence Team”</a> de la UAM y del <a href="https://www.uai.cl/goblab" rel="noopener">“Ethical, Responsible and Transparent Algorithms Project”</a> de la UAI, en colaboración con BID Lab (el laboratorio de innovación del Grupo BID).',
  'about.suggestTitle': 'Sugerir una herramienta',
  'about.suggest':
    '¿Conoces una herramienta que debería estar en la tipología? Escribe a <a href="mailto:ricardo.ortegab@autonoma.edu.co">ricardo.ortegab@autonoma.edu.co</a> con su nombre, un enlace y las etapas y principios con los que ayuda.',
  'about.articleKicker': 'El artículo',
  'about.authors':
    'Ortega-Bolaños, R., Bernal-Salcedo, J., Germán Ortiz, M., Galeano Sarmiento, J., Ruz, G. A. y Tabares-Soto, R.',
  'about.articleMeta': '<i>Artificial Intelligence Review</i> 57, 110 (2024) · Acceso abierto',
  'about.read': 'Leer el artículo',
  'about.cite': 'Cómo citarlo',
};

export default es;
