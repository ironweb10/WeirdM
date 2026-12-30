const createFFmpeg = window.FFmpeg?.createFFmpeg;
const FFMPEG_CORE_PATH = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js';
const FFMPEG_OPTIONS = { log: false, corePath: FFMPEG_CORE_PATH };

let ffmpeg = typeof createFFmpeg === 'function' ? createFFmpeg({ ...FFMPEG_OPTIONS }) : null;
let sourceFps = 30;
let sourceWidth = 1280;
let sourceHeight = 720;
let outputFps = 30;
let currentMode = 'bounce';
let sourceObjectUrl = null;
let audioObjectUrl = null;
let outputObjectUrl = null;
let coverObjectUrl = null;
let endObjectUrl = null;
let extraAudioFilename = null;
let sourceHasAudio = false;
let sourceFrameCount = 0;
let coverFrameCount = 0;
let endFrameCount = 0;
let outputDuration = 0;
let isProcessing = false;

const $ = (id) => document.getElementById(id);
const filePicker = $('filepicker');
const audioPicker = $('audio-picker');
const startButton = $('start-button');
const sourcePreview = $('source-preview');
const outputPreview = $('output-preview');
const statusMessage = $('status-message');
const progressWrap = $('progress-wrap');
const progressBar = $('progress-bar');
const progressPercent = $('progress-percent');
const progressLabel = $('progress-label');
const downloadButton = $('download-button');
const translations = {
    es: {
        localProcessing: 'Procesamiento local', language: 'Idioma', studioLabel: 'CREADOR DE VÍDEOS WEBM',
        headlineLead: 'Haz que tu vídeo', headlineAccent: 'cobre vida.', subheadline: 'Crea efectos de redimensionado, añade imágenes y ajusta el audio. Todo se procesa en tu navegador.',
        mediaTitle: 'Archivos multimedia', mediaDesc: 'Selecciona el vídeo y, opcionalmente, una pista de audio.', videoFile: 'Vídeo principal', chooseVideo: 'Haz clic para seleccionar un vídeo', browseFiles: 'Examinar archivos',
        extraAudio: 'Audio adicional', optionalAudio: 'Opcional · MP3, WAV, OGG…', addAudio: 'Añadir audio', audioMode: 'Cómo usar el audio adicional', replaceAudio: 'Reemplazar el audio original', mixAudio: 'Mezclar con el audio original',
        previewTitle: 'Previsualización', previewDesc: 'Comprueba el archivo y el efecto antes de exportar.', livePreview: 'VISTA PREVIA', sourcePreview: 'Vídeo original', sourceTag: 'FUENTE', previewPlaceholder: 'Tu vídeo aparecerá aquí', noVideo: 'Ningún vídeo seleccionado', resultPreview: 'Resultado', resultTag: 'EXPORTADO', resultPlaceholder: 'El resultado aparecerá después de crear el WebM', waitingExport: 'Esperando la exportación', previewHint: 'La vista previa aplica una simulación visual del efecto seleccionado. El archivo exportado contiene el procesamiento final.',
        effectTitle: 'Efecto de vídeo', effectDesc: 'Elige el comportamiento del tamaño durante la reproducción.', bounceMode: 'Rebote', bounceDesc: 'Movimiento suave y continuo', randomMode: 'Aleatorio', randomDesc: 'Cambios de tamaño impredecibles', trimMode: 'Recortar bordes', trimDesc: 'Elimina márgenes uniformes', hideMode: 'Ocultar', hideDesc: 'Comprime el vídeo verticalmente hacia el centro',
        hideSettings: 'Ajustes de ocultación', hideSpeed: 'Velocidad de ocultación', hideDelay: 'Comenzar después de', hideSlow: 'Lento', hideFast: 'Rápido', hideNote: 'Compresión vertical centrada', bounceSettings: 'Ajustes del rebote', independentAxes: 'Ejes independientes', horizontal: 'Horizontal', vertical: 'Vertical', movement: 'Movimiento', fixed: 'Fijo', speed: 'Velocidad', speedUnit: '×', sinusoidal: 'Sinusoidal', cosinusoidal: 'Cosenoidal', intensity: 'Intensidad del efecto', subtle: 'Sutil', strong: 'Intenso',
        randomSettings: 'Ajustes aleatorios', randomRange: 'Rango personalizable', minimumSize: 'Tamaño mínimo', maximumSize: 'Tamaño máximo', trimSettings: 'Ajustes del recorte', trimNote: 'Bordes de color uniforme', colorTolerance: 'Tolerancia de color', exact: 'Exacto', tolerant: 'Más tolerante',
        imageTitle: 'Imágenes de entrada y salida', imageDesc: 'Añade una portada al inicio o una imagen al terminar el vídeo.', coverImage: 'Imagen de portada', coverDesc: 'Se muestra antes del vídeo', uploadImage: 'Subir imagen', duration: 'Duración', seconds: 'seg', fitMode: 'Ajuste', fill: 'Rellenar', fit: 'Encajar', removeImage: 'Quitar imagen', endImage: 'Imagen final', endDesc: 'Se muestra después del vídeo',
        audioTitle: 'Audio y volumen', volumeBoost: 'Potenciador de volumen', volumeNote: 'El limitador reduce los picos para evitar saturación excesiva.', audioFade: 'Fundido de salida del audio', noFade: 'Desactivado', exportTitle: 'Exportación', frameRate: 'Fotogramas por segundo', originalFps: 'Mantener original', quality: 'Calidad WebM (CRF)', higherQuality: 'Más calidad', smallerFile: 'Menor tamaño', outputName: 'Nombre del archivo', format: 'Formato', processing: 'Procesamiento', browserOnly: 'En navegador', createVideo: 'Crear vídeo WebM', preparing: 'Preparando…', downloadWebm: 'Descargar WebM', readyStatus: 'Listo para empezar. Selecciona un vídeo.', privacyNote: 'Tus archivos se procesan localmente en este navegador. No se suben a un servidor.', footerText: 'Creador de WebM · Procesamiento local',
        processingText: 'Procesando vídeo…', loadingEngine: 'Cargando motor de vídeo…', extractingFrames: 'Extrayendo fotogramas…', applyingEffects: 'Aplicando efectos…', encodingVideo: 'Codificando vídeo…', finalizingAudio: 'Añadiendo audio y finalizando…', exportDone: 'WebM creado correctamente.', chooseVideoError: 'Selecciona primero un vídeo.', invalidVideo: 'No se ha podido abrir este vídeo. Prueba con otro formato.', processingError: 'No se pudo crear el vídeo: ', engineError: 'No se pudo cargar el motor de vídeo. Comprueba tu conexión y vuelve a intentarlo.', isolationError: 'El servidor no ha activado el aislamiento necesario para el motor de vídeo. Despliega la carpeta del proyecto con los encabezados incluidos (vercel.json, _headers o .htaccess) y vuelve a cargar. No abras index.html directamente como archivo local.', engineLoadError: 'No se pudo descargar o iniciar el motor WebAssembly. Comprueba que los archivos del CDN no estén bloqueados y que el proyecto se haya desplegado desde la carpeta correcta. Detalle: ', magickError: 'No se ha cargado el módulo de imagen. Recarga la página y vuelve a intentarlo.',
        sourceInfo: '{width} × {height} · {duration}', fileSelected: 'Archivo seleccionado', mixFallback: 'El vídeo no contiene audio; se usará la pista adicional.', audioMissing: 'El archivo no contiene una pista de audio utilizable.', outputMeta: 'Duración aproximada: {duration}',
        statusLoading: 'Cargando motor de vídeo…', statusReading: 'Analizando el vídeo…', statusFrames: 'Preparando {count} fotogramas…', statusEffects: 'Procesando fotograma {current} de {total}…', statusEncode: 'Generando segmentos WebM…', statusMux: 'Uniendo vídeo y audio…', statusReady: 'Listo para exportar.',
        secondsUnit: 's', minutesUnit: 'min'
    },
    en: {
        localProcessing: 'Local processing', language: 'Language', studioLabel: 'WEBM VIDEO CREATOR', headlineLead: 'Make your video', headlineAccent: 'come alive.', subheadline: 'Create resizing effects, add images and tune the audio. Everything is processed in your browser.',
        mediaTitle: 'Media files', mediaDesc: 'Choose a video and, optionally, an audio track.', videoFile: 'Main video', chooseVideo: 'Click to select a video', browseFiles: 'Browse files', extraAudio: 'Additional audio', optionalAudio: 'Optional · MP3, WAV, OGG…', addAudio: 'Add audio', audioMode: 'How to use additional audio', replaceAudio: 'Replace original audio', mixAudio: 'Mix with original audio',
        previewTitle: 'Preview', previewDesc: 'Check the file and effect before exporting.', livePreview: 'LIVE PREVIEW', sourcePreview: 'Original video', sourceTag: 'SOURCE', previewPlaceholder: 'Your video will appear here', noVideo: 'No video selected', resultPreview: 'Result', resultTag: 'EXPORTED', resultPlaceholder: 'Your result will appear after creating the WebM', waitingExport: 'Waiting for export', previewHint: 'The preview simulates the selected effect visually. The exported file contains the final processing.',
        effectTitle: 'Video effect', effectDesc: 'Choose how the video size changes during playback.', bounceMode: 'Bounce', bounceDesc: 'Smooth, continuous movement', randomMode: 'Random', randomDesc: 'Unpredictable size changes', trimMode: 'Trim edges', trimDesc: 'Remove uniform borders', hideMode: 'Hide', hideDesc: 'Compresses the video vertically toward the center', hideSettings: 'Hide settings', hideSpeed: 'Hide speed', hideDelay: 'Start after', hideSlow: 'Slow', hideFast: 'Fast', hideNote: 'Centered vertical collapse', bounceSettings: 'Bounce settings', independentAxes: 'Independent axes', horizontal: 'Horizontal', vertical: 'Vertical', movement: 'Movement', fixed: 'Fixed', speed: 'Speed', speedUnit: '×', sinusoidal: 'Sine', cosinusoidal: 'Cosine', intensity: 'Effect intensity', subtle: 'Subtle', strong: 'Strong',
        randomSettings: 'Random settings', randomRange: 'Custom range', minimumSize: 'Minimum size', maximumSize: 'Maximum size', trimSettings: 'Trim settings', trimNote: 'Uniform-color borders', colorTolerance: 'Color tolerance', exact: 'Exact', tolerant: 'More tolerant', imageTitle: 'Start and end images', imageDesc: 'Add a cover at the beginning or an image after the video.', coverImage: 'Cover image', coverDesc: 'Shown before the video', uploadImage: 'Upload image', duration: 'Duration', seconds: 'sec', fitMode: 'Fit', fill: 'Fill', fit: 'Contain', removeImage: 'Remove image', endImage: 'End image', endDesc: 'Shown after the video',
        audioTitle: 'Audio and volume', volumeBoost: 'Volume booster', volumeNote: 'The limiter controls peaks to reduce excessive clipping.', audioFade: 'Audio fade-out', noFade: 'Off', exportTitle: 'Export', frameRate: 'Frames per second', originalFps: 'Keep original', quality: 'WebM quality (CRF)', higherQuality: 'Higher quality', smallerFile: 'Smaller file', outputName: 'File name', format: 'Format', processing: 'Processing', browserOnly: 'In browser', createVideo: 'Create WebM video', preparing: 'Preparing…', downloadWebm: 'Download WebM', readyStatus: 'Ready to start. Select a video.', privacyNote: 'Your files are processed locally in this browser. Nothing is uploaded to a server.', footerText: 'WebM creator · Local processing',
        processingText: 'Processing video…', loadingEngine: 'Loading video engine…', extractingFrames: 'Extracting frames…', applyingEffects: 'Applying effects…', encodingVideo: 'Encoding video…', finalizingAudio: 'Adding audio and finishing…', exportDone: 'WebM created successfully.', chooseVideoError: 'Select a video first.', invalidVideo: 'This video could not be opened. Try another format.', processingError: 'Could not create the video: ', engineError: 'The video engine could not be loaded. Check your connection and try again.', isolationError: 'The server has not enabled the isolation required by the video engine. Deploy the project folder with the included headers (vercel.json, _headers or .htaccess), then reload. Do not open index.html directly as a local file.', engineLoadError: 'The WebAssembly engine could not be downloaded or started. Check whether CDN files are blocked and whether the correct project folder was deployed. Details: ', magickError: 'The image module has not loaded. Refresh the page and try again.', sourceInfo: '{width} × {height} · {duration}', fileSelected: 'File selected', mixFallback: 'The video has no audio; the additional track will be used on its own.', audioMissing: 'The file does not contain a usable audio track.', outputMeta: 'Approximate duration: {duration}',
        statusLoading: 'Loading video engine…', statusReading: 'Reading video…', statusFrames: 'Preparing {count} frames…', statusEffects: 'Processing frame {current} of {total}…', statusEncode: 'Creating WebM segments…', statusMux: 'Combining video and audio…', statusReady: 'Ready to export.', secondsUnit: 's', minutesUnit: 'min'
    },
    fr: {
        localProcessing: 'Traitement local', language: 'Langue', studioLabel: 'CRÉATEUR VIDÉO WEBM', headlineLead: 'Donnez vie à', headlineAccent: 'vos vidéos.', subheadline: 'Créez des effets de redimensionnement, ajoutez des images et réglez le son. Tout est traité dans votre navigateur.',
        mediaTitle: 'Fichiers multimédias', mediaDesc: 'Choisissez une vidéo et, facultativement, une piste audio.', videoFile: 'Vidéo principale', chooseVideo: 'Cliquez pour choisir une vidéo', browseFiles: 'Parcourir les fichiers', extraAudio: 'Audio supplémentaire', optionalAudio: 'Facultatif · MP3, WAV, OGG…', addAudio: 'Ajouter un audio', audioMode: 'Utilisation de l’audio supplémentaire', replaceAudio: 'Remplacer l’audio d’origine', mixAudio: 'Mixer avec l’audio d’origine',
        previewTitle: 'Aperçu', previewDesc: 'Vérifiez le fichier et l’effet avant l’exportation.', livePreview: 'APERÇU EN DIRECT', sourcePreview: 'Vidéo originale', sourceTag: 'SOURCE', previewPlaceholder: 'Votre vidéo apparaîtra ici', noVideo: 'Aucune vidéo sélectionnée', resultPreview: 'Résultat', resultTag: 'EXPORTÉ', resultPlaceholder: 'Le résultat apparaîtra après la création du WebM', waitingExport: 'En attente de l’exportation', previewHint: 'L’aperçu simule visuellement l’effet choisi. Le fichier exporté contient le traitement final.',
        effectTitle: 'Effet vidéo', effectDesc: 'Choisissez le comportement de la taille pendant la lecture.', bounceMode: 'Rebond', bounceDesc: 'Mouvement fluide et continu', randomMode: 'Aléatoire', randomDesc: 'Variations de taille imprévisibles', trimMode: 'Rogner les bords', trimDesc: 'Supprime les bordures uniformes', hideMode: 'Masquer', hideDesc: 'Compresse la vidéo verticalement vers le centre', hideSettings: 'Réglages du masquage', hideSpeed: 'Vitesse du masquage', hideDelay: 'Commencer après', hideSlow: 'Lent', hideFast: 'Rapide', hideNote: 'Compression verticale centrée', bounceSettings: 'Réglages du rebond', independentAxes: 'Axes indépendants', horizontal: 'Horizontal', vertical: 'Vertical', movement: 'Mouvement', fixed: 'Fixe', speed: 'Vitesse', speedUnit: '×', sinusoidal: 'Sinusoïdal', cosinusoidal: 'Cosinusoïdal', intensity: 'Intensité de l’effet', subtle: 'Léger', strong: 'Fort',
        randomSettings: 'Réglages aléatoires', randomRange: 'Plage personnalisable', minimumSize: 'Taille minimale', maximumSize: 'Taille maximale', trimSettings: 'Réglages du rognage', trimNote: 'Bordures de couleur uniforme', colorTolerance: 'Tolérance de couleur', exact: 'Exact', tolerant: 'Plus tolérant', imageTitle: 'Images de début et de fin', imageDesc: 'Ajoutez une couverture au début ou une image après la vidéo.', coverImage: 'Image de couverture', coverDesc: 'Affichée avant la vidéo', uploadImage: 'Importer une image', duration: 'Durée', seconds: 's', fitMode: 'Ajustement', fill: 'Remplir', fit: 'Adapter', removeImage: 'Supprimer l’image', endImage: 'Image finale', endDesc: 'Affichée après la vidéo',
        audioTitle: 'Audio et volume', volumeBoost: 'Amplificateur de volume', volumeNote: 'Le limiteur contrôle les pics pour réduire la saturation excessive.', audioFade: 'Fondu audio de sortie', noFade: 'Désactivé', exportTitle: 'Exportation', frameRate: 'Images par seconde', originalFps: 'Conserver l’original', quality: 'Qualité WebM (CRF)', higherQuality: 'Meilleure qualité', smallerFile: 'Fichier plus léger', outputName: 'Nom du fichier', format: 'Format', processing: 'Traitement', browserOnly: 'Dans le navigateur', createVideo: 'Créer la vidéo WebM', preparing: 'Préparation…', downloadWebm: 'Télécharger WebM', readyStatus: 'Prêt. Sélectionnez une vidéo.', privacyNote: 'Vos fichiers sont traités localement dans ce navigateur. Aucun envoi vers un serveur.', footerText: 'Créateur WebM · Traitement local',
        processingText: 'Traitement de la vidéo…', loadingEngine: 'Chargement du moteur vidéo…', extractingFrames: 'Extraction des images…', applyingEffects: 'Application des effets…', encodingVideo: 'Encodage de la vidéo…', finalizingAudio: 'Ajout de l’audio et finalisation…', exportDone: 'WebM créé avec succès.', chooseVideoError: 'Sélectionnez d’abord une vidéo.', invalidVideo: 'Impossible d’ouvrir cette vidéo. Essayez un autre format.', processingError: 'Impossible de créer la vidéo : ', engineError: 'Impossible de charger le moteur vidéo. Vérifiez votre connexion puis réessayez.', isolationError: 'Le serveur n’a pas activé l’isolation requise par le moteur vidéo. Déployez le dossier du projet avec les en-têtes inclus (vercel.json, _headers ou .htaccess), puis rechargez la page. N’ouvrez pas index.html directement comme fichier local.', engineLoadError: 'Le moteur WebAssembly n’a pas pu être téléchargé ou démarré. Vérifiez que les fichiers CDN ne sont pas bloqués et que le bon dossier du projet a été déployé. Détails : ', magickError: 'Le module image n’est pas chargé. Actualisez la page puis réessayez.', sourceInfo: '{width} × {height} · {duration}', fileSelected: 'Fichier sélectionné', mixFallback: 'La vidéo ne contient pas de son ; seule la piste supplémentaire sera utilisée.', audioMissing: 'Le fichier ne contient aucune piste audio utilisable.', outputMeta: 'Durée approximative : {duration}', statusLoading: 'Chargement du moteur vidéo…', statusReading: 'Analyse de la vidéo…', statusFrames: 'Préparation de {count} images…', statusEffects: 'Traitement de l’image {current} sur {total}…', statusEncode: 'Création des segments WebM…', statusMux: 'Assemblage de la vidéo et de l’audio…', statusReady: 'Prêt à exporter.', secondsUnit: 's', minutesUnit: 'min'
    },
    de: {
        localProcessing: 'Lokale Verarbeitung', language: 'Sprache', studioLabel: 'WEBM-VIDEO-ERSTELLER', headlineLead: 'Erwecke dein Video', headlineAccent: 'zum Leben.', subheadline: 'Erstelle Größenänderungseffekte, füge Bilder hinzu und passe den Ton an. Alles wird im Browser verarbeitet.',
        mediaTitle: 'Mediendateien', mediaDesc: 'Wähle ein Video und optional eine Audiospur aus.', videoFile: 'Hauptvideo', chooseVideo: 'Klicken, um ein Video auszuwählen', browseFiles: 'Dateien durchsuchen', extraAudio: 'Zusätzliches Audio', optionalAudio: 'Optional · MP3, WAV, OGG…', addAudio: 'Audio hinzufügen', audioMode: 'Zusätzliches Audio verwenden', replaceAudio: 'Originalton ersetzen', mixAudio: 'Mit Originalton mischen',
        previewTitle: 'Vorschau', previewDesc: 'Prüfe Datei und Effekt vor dem Export.', livePreview: 'LIVE-VORSCHAU', sourcePreview: 'Originalvideo', sourceTag: 'QUELLE', previewPlaceholder: 'Dein Video erscheint hier', noVideo: 'Kein Video ausgewählt', resultPreview: 'Ergebnis', resultTag: 'EXPORTIERT', resultPlaceholder: 'Das Ergebnis erscheint nach der WebM-Erstellung', waitingExport: 'Warte auf Export', previewHint: 'Die Vorschau simuliert den gewählten Effekt visuell. Die exportierte Datei enthält die endgültige Verarbeitung.',
        effectTitle: 'Videoeffekt', effectDesc: 'Lege fest, wie sich die Videogröße während der Wiedergabe verändert.', bounceMode: 'Springen', bounceDesc: 'Gleichmäßige, fließende Bewegung', randomMode: 'Zufällig', randomDesc: 'Unvorhersehbare Größenänderungen', trimMode: 'Ränder zuschneiden', trimDesc: 'Entfernt gleichmäßige Ränder', hideMode: 'Ausblenden', hideDesc: 'Komprimiert das Video vertikal zur Mitte', hideSettings: 'Ausblendeinstellungen', hideSpeed: 'Ausblendgeschwindigkeit', hideDelay: 'Start nach', hideSlow: 'Langsam', hideFast: 'Schnell', hideNote: 'Zentrierte vertikale Verkleinerung', bounceSettings: 'Sprungeinstellungen', independentAxes: 'Unabhängige Achsen', horizontal: 'Horizontal', vertical: 'Vertikal', movement: 'Bewegung', fixed: 'Fest', speed: 'Geschwindigkeit', speedUnit: '×', sinusoidal: 'Sinusförmig', cosinusoidal: 'Kosinusförmig', intensity: 'Effektstärke', subtle: 'Sanft', strong: 'Stark',
        randomSettings: 'Zufallseinstellungen', randomRange: 'Anpassbarer Bereich', minimumSize: 'Mindestgröße', maximumSize: 'Maximalgröße', trimSettings: 'Zuschneideeinstellungen', trimNote: 'Einfarbige Ränder', colorTolerance: 'Farbtoleranz', exact: 'Exakt', tolerant: 'Toleranter', imageTitle: 'Start- und Endbilder', imageDesc: 'Füge am Anfang ein Titelbild oder nach dem Video ein Endbild hinzu.', coverImage: 'Titelbild', coverDesc: 'Wird vor dem Video angezeigt', uploadImage: 'Bild hochladen', duration: 'Dauer', seconds: 'Sek.', fitMode: 'Anpassung', fill: 'Füllen', fit: 'Einpassen', removeImage: 'Bild entfernen', endImage: 'Endbild', endDesc: 'Wird nach dem Video angezeigt',
        audioTitle: 'Audio und Lautstärke', volumeBoost: 'Lautstärkeverstärker', volumeNote: 'Der Limiter kontrolliert Spitzen und reduziert Übersteuerungen.', audioFade: 'Audio-Ausblenden', noFade: 'Aus', exportTitle: 'Export', frameRate: 'Bilder pro Sekunde', originalFps: 'Original beibehalten', quality: 'WebM-Qualität (CRF)', higherQuality: 'Höhere Qualität', smallerFile: 'Kleinere Datei', outputName: 'Dateiname', format: 'Format', processing: 'Verarbeitung', browserOnly: 'Im Browser', createVideo: 'WebM-Video erstellen', preparing: 'Vorbereitung…', downloadWebm: 'WebM herunterladen', readyStatus: 'Bereit. Wähle ein Video aus.', privacyNote: 'Deine Dateien werden lokal in diesem Browser verarbeitet und nicht auf einen Server hochgeladen.', footerText: 'WebM-Ersteller · Lokale Verarbeitung',
        processingText: 'Video wird verarbeitet…', loadingEngine: 'Video-Engine wird geladen…', extractingFrames: 'Frames werden extrahiert…', applyingEffects: 'Effekte werden angewendet…', encodingVideo: 'Video wird codiert…', finalizingAudio: 'Audio wird hinzugefügt…', exportDone: 'WebM erfolgreich erstellt.', chooseVideoError: 'Wähle zuerst ein Video aus.', invalidVideo: 'Dieses Video konnte nicht geöffnet werden. Versuche ein anderes Format.', processingError: 'Video konnte nicht erstellt werden: ', engineError: 'Video-Engine konnte nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.', isolationError: 'Der Server hat die für die Video-Engine erforderliche Isolation nicht aktiviert. Stelle den Projektordner mit den enthaltenen Header-Dateien bereit (vercel.json, _headers oder .htaccess) und lade die Seite neu. Öffne index.html nicht direkt als lokale Datei.', engineLoadError: 'Die WebAssembly-Engine konnte nicht heruntergeladen oder gestartet werden. Prüfe, ob CDN-Dateien blockiert werden und ob der richtige Projektordner bereitgestellt wurde. Details: ', magickError: 'Das Bildmodul wurde nicht geladen. Lade die Seite neu und versuche es erneut.', sourceInfo: '{width} × {height} · {duration}', fileSelected: 'Datei ausgewählt', mixFallback: 'Das Video enthält keinen Ton; nur die zusätzliche Audiospur wird verwendet.', audioMissing: 'Die Datei enthält keine verwendbare Audiospur.', outputMeta: 'Ungefähre Dauer: {duration}', statusLoading: 'Video-Engine wird geladen…', statusReading: 'Video wird analysiert…', statusFrames: '{count} Frames werden vorbereitet…', statusEffects: 'Frame {current} von {total} wird verarbeitet…', statusEncode: 'WebM-Segmente werden erstellt…', statusMux: 'Video und Audio werden zusammengefügt…', statusReady: 'Exportbereit.', secondsUnit: 's', minutesUnit: 'min'
    },
    pt: {
        localProcessing: 'Processamento local', language: 'Idioma', studioLabel: 'CRIADOR DE VÍDEOS WEBM', headlineLead: 'Dê vida ao seu', headlineAccent: 'vídeo.', subheadline: 'Crie efeitos de redimensionamento, adicione imagens e ajuste o áudio. Tudo é processado no seu navegador.',
        mediaTitle: 'Ficheiros multimédia', mediaDesc: 'Selecione um vídeo e, opcionalmente, uma faixa de áudio.', videoFile: 'Vídeo principal', chooseVideo: 'Clique para selecionar um vídeo', browseFiles: 'Procurar ficheiros', extraAudio: 'Áudio adicional', optionalAudio: 'Opcional · MP3, WAV, OGG…', addAudio: 'Adicionar áudio', audioMode: 'Como utilizar o áudio adicional', replaceAudio: 'Substituir o áudio original', mixAudio: 'Misturar com o áudio original',
        previewTitle: 'Pré-visualização', previewDesc: 'Verifique o ficheiro e o efeito antes de exportar.', livePreview: 'PRÉ-VISUALIZAÇÃO', sourcePreview: 'Vídeo original', sourceTag: 'ORIGEM', previewPlaceholder: 'O seu vídeo aparecerá aqui', noVideo: 'Nenhum vídeo selecionado', resultPreview: 'Resultado', resultTag: 'EXPORTADO', resultPlaceholder: 'O resultado aparecerá depois de criar o WebM', waitingExport: 'À espera da exportação', previewHint: 'A pré-visualização simula visualmente o efeito selecionado. O ficheiro exportado contém o processamento final.',
        effectTitle: 'Efeito de vídeo', effectDesc: 'Escolha como o tamanho do vídeo muda durante a reprodução.', bounceMode: 'Oscilação', bounceDesc: 'Movimento suave e contínuo', randomMode: 'Aleatório', randomDesc: 'Alterações de tamanho imprevisíveis', trimMode: 'Cortar margens', trimDesc: 'Remove margens uniformes', hideMode: 'Ocultar', hideDesc: 'Comprime o vídeo verticalmente em direção ao centro', hideSettings: 'Definições de ocultação', hideSpeed: 'Velocidade de ocultação', hideDelay: 'Começar após', hideSlow: 'Lento', hideFast: 'Rápido', hideNote: 'Compressão vertical centrada', bounceSettings: 'Definições da oscilação', independentAxes: 'Eixos independentes', horizontal: 'Horizontal', vertical: 'Vertical', movement: 'Movimento', fixed: 'Fixo', speed: 'Velocidade', speedUnit: '×', sinusoidal: 'Senoidal', cosinusoidal: 'Cossenoidal', intensity: 'Intensidade do efeito', subtle: 'Suave', strong: 'Forte',
        randomSettings: 'Definições aleatórias', randomRange: 'Intervalo personalizável', minimumSize: 'Tamanho mínimo', maximumSize: 'Tamanho máximo', trimSettings: 'Definições do corte', trimNote: 'Margens de cor uniforme', colorTolerance: 'Tolerância de cor', exact: 'Exato', tolerant: 'Mais tolerante', imageTitle: 'Imagens de início e fim', imageDesc: 'Adicione uma capa no início ou uma imagem depois do vídeo.', coverImage: 'Imagem de capa', coverDesc: 'É apresentada antes do vídeo', uploadImage: 'Carregar imagem', duration: 'Duração', seconds: 's', fitMode: 'Ajuste', fill: 'Preencher', fit: 'Enquadrar', removeImage: 'Remover imagem', endImage: 'Imagem final', endDesc: 'É apresentada depois do vídeo',
        audioTitle: 'Áudio e volume', volumeBoost: 'Amplificador de volume', volumeNote: 'O limitador controla os picos para reduzir a distorção excessiva.', audioFade: 'Desvanecimento do áudio', noFade: 'Desativado', exportTitle: 'Exportação', frameRate: 'Fotogramas por segundo', originalFps: 'Manter original', quality: 'Qualidade WebM (CRF)', higherQuality: 'Maior qualidade', smallerFile: 'Ficheiro menor', outputName: 'Nome do ficheiro', format: 'Formato', processing: 'Processamento', browserOnly: 'No navegador', createVideo: 'Criar vídeo WebM', preparing: 'A preparar…', downloadWebm: 'Transferir WebM', readyStatus: 'Pronto. Selecione um vídeo.', privacyNote: 'Os seus ficheiros são processados localmente neste navegador. Não são enviados para um servidor.', footerText: 'Criador WebM · Processamento local',
        processingText: 'A processar vídeo…', loadingEngine: 'A carregar motor de vídeo…', extractingFrames: 'A extrair fotogramas…', applyingEffects: 'A aplicar efeitos…', encodingVideo: 'A codificar vídeo…', finalizingAudio: 'A adicionar áudio e a finalizar…', exportDone: 'WebM criado com sucesso.', chooseVideoError: 'Selecione primeiro um vídeo.', invalidVideo: 'Não foi possível abrir este vídeo. Experimente outro formato.', processingError: 'Não foi possível criar o vídeo: ', engineError: 'Não foi possível carregar o motor de vídeo. Verifique a ligação e tente novamente.', isolationError: 'O servidor não ativou o isolamento necessário para o motor de vídeo. Publique a pasta do projeto com os cabeçalhos incluídos (vercel.json, _headers ou .htaccess) e volte a carregar. Não abra index.html diretamente como ficheiro local.', engineLoadError: 'Não foi possível transferir ou iniciar o motor WebAssembly. Verifique se os ficheiros CDN estão bloqueados e se publicou a pasta correta do projeto. Detalhes: ', magickError: 'O módulo de imagem não foi carregado. Atualize a página e tente novamente.', sourceInfo: '{width} × {height} · {duration}', fileSelected: 'Ficheiro selecionado', mixFallback: 'O vídeo não contém áudio; será utilizada apenas a faixa adicional.', audioMissing: 'O ficheiro não contém uma faixa de áudio utilizável.', outputMeta: 'Duração aproximada: {duration}', statusLoading: 'A carregar motor de vídeo…', statusReading: 'A analisar vídeo…', statusFrames: 'A preparar {count} fotogramas…', statusEffects: 'A processar fotograma {current} de {total}…', statusEncode: 'A criar segmentos WebM…', statusMux: 'A combinar vídeo e áudio…', statusReady: 'Pronto para exportar.', secondsUnit: 's', minutesUnit: 'min'
    }
};

let currentLanguage = 'es';
const t = (key) => (translations[currentLanguage] && translations[currentLanguage][key]) || translations.en[key] || key;
const formatText = (key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), t(key));

function applyLanguage(language) {
    currentLanguage = translations[language] ? language : 'es';
    document.documentElement.lang = currentLanguage;
    document.querySelectorAll('[data-i18n]').forEach((element) => {
        const key = element.dataset.i18n;
        if (translations[currentLanguage][key]) element.textContent = translations[currentLanguage][key];
    });
    $('language').value = currentLanguage;
}

function setStatus(message, state = '') {
    statusMessage.textContent = message;
    statusMessage.className = `export-status ${state}`.trim();
}

function setProgress(percent, message) {
    const value = Math.max(0, Math.min(100, Math.round(percent)));
    progressWrap.hidden = false;
    progressBar.style.width = `${value}%`;
    progressPercent.textContent = `${value}%`;
    if (message) progressLabel.textContent = message;
}

function setModeOptions() {
    currentMode = document.querySelector('input[name="mode"]:checked')?.value || 'bounce';
    $('bounce-options').hidden = currentMode !== 'bounce';
    $('random-options').hidden = currentMode !== 'random';
    $('trim-options').hidden = currentMode !== 'trim';
    $('hide-options').hidden = currentMode !== 'hide';
    updatePreviewScale();
}

function numericValue(id, fallback, minimum, maximum) {
    const raw = Number($(id).value);
    return Number.isFinite(raw) ? Math.min(maximum, Math.max(minimum, raw)) : fallback;
}

function getBounceSize(frame) {
    const intensity = numericValue('bounce-intensity', 80, 5, 100);
    const funcs = {
        none: () => 100,
        sin: (speed) => Math.sin(frame * speed / Math.max(1, sourceFps)),
        cos: (speed) => Math.cos(frame * speed / Math.max(1, sourceFps))
    };
    const calculate = (axis, styleId, speedId) => {
        const style = $(styleId).value;
        if (style === 'none') return 100;
        const wave = (funcs[style](numericValue(speedId, 10, 1, 50)) + 1) / 2;
        return Math.ceil(100 - intensity + wave * intensity);
    };
    return {
        horizontal: calculate('h', 'bounce-h-style', 'bounce-h-speed'),
        vertical: calculate('v', 'bounce-v-style', 'bounce-v-speed')
    };
}

function pseudoRandom(seed) {
    const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return value - Math.floor(value);
}

function getRandomSize(frame) {
    const minimum = numericValue('random-min', 20, 1, 95);
    const maximum = Math.max(minimum, numericValue('random-max', 100, 5, 100));
    const interval = Math.floor(frame / 4);
    const randomScale = (seed) => Math.ceil(minimum + pseudoRandom(interval * 7 + seed) * (maximum - minimum));
    return {
        horizontal: $('random-h').checked ? randomScale(11) : 100,
        vertical: $('random-v').checked ? randomScale(29) : 100
    };
}

function getHideSize(elapsedSeconds) {
    const speed = numericValue('hide-speed', 1, 0.25, 4);
    const delay = numericValue('hide-delay', 2, 0, 60);
    const progress = Math.max(0, Math.min(1, (elapsedSeconds - delay) * speed));
    const eased = progress * progress * (3 - 2 * progress);
    return { horizontal: 100, vertical: Math.max(0.1, (1 - eased) * 100) };
}

function getFrameSize(frame) {
    if (currentMode === 'hide') {
        const elapsedSeconds = Math.max(0, frame - 1 - coverFrameCount) / Math.max(1, sourceFps);
        return getHideSize(elapsedSeconds);
    }
    if (frame === 1 || currentMode === 'trim') return { horizontal: 100, vertical: 100 };
    if (currentMode === 'bounce') return getBounceSize(frame);
    return getRandomSize(frame);
}

function updatePreviewScale() {
    if (!sourcePreview.src || !Number.isFinite(sourcePreview.currentTime)) return;
    const frame = Math.max(1, Math.floor(sourcePreview.currentTime * (Number(sourceFps) || 30)) + 1);
    const size = currentMode === 'hide' ? getHideSize(sourcePreview.currentTime) : getFrameSize(frame);
    sourcePreview.style.transform = `scale(${size.horizontal / 100}, ${size.vertical / 100})`;
}

function formatDuration(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '—';
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return mins ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs} ${t('secondsUnit')}`;
}

function updateRangeOutputs() {
    $('bounce-intensity-value').textContent = `${$('bounce-intensity').value}%`;
    $('random-min-value').textContent = `${$('random-min').value}%`;
    $('random-max-value').textContent = `${$('random-max').value}%`;
    $('trim-fuzz-value').textContent = `${$('trim-fuzz').value}%`;
    $('hide-speed-value').textContent = `${Number($('hide-speed').value).toFixed(2).replace(/\.?0+$/, '')}×`;
    $('volume-value').textContent = `${$('volume-boost').value}%`;
    $('crf-value').textContent = $('crf').value;
    if (Number($('random-min').value) > Number($('random-max').value)) {
        $('random-max').value = $('random-min').value;
        $('random-max-value').textContent = `${$('random-max').value}%`;
    }
    updatePreviewScale();
}

function setFileName(id, file, fallbackKey) {
    $(id).textContent = file ? file.name : t(fallbackKey);
    $(id).title = file ? file.name : '';
}

function resetOutput() {
    if (outputObjectUrl) URL.revokeObjectURL(outputObjectUrl);
    outputObjectUrl = null;
    outputPreview.removeAttribute('src');
    outputPreview.load();
    $('output-empty').hidden = false;
    $('output-meta').textContent = t('waitingExport');
    downloadButton.hidden = true;
}

filePicker.addEventListener('change', () => {
    const file = filePicker.files?.[0];
    if (!file) return;
    if (sourceObjectUrl) URL.revokeObjectURL(sourceObjectUrl);
    sourceObjectUrl = URL.createObjectURL(file);
    sourcePreview.src = sourceObjectUrl;
    sourcePreview.load();
    $('source-empty').hidden = true;
    $('source-meta').textContent = file.name;
    setFileName('video-file-name', file, 'chooseVideo');
    setStatus(t('statusReady'));
    $('filename').value = file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'weirdm-video';
    resetOutput();
});

sourcePreview.addEventListener('loadedmetadata', () => {
    const width = sourcePreview.videoWidth;
    const height = sourcePreview.videoHeight;
    $('source-meta').textContent = formatText('sourceInfo', { width, height, duration: formatDuration(sourcePreview.duration) });
    updatePreviewScale();
});
sourcePreview.addEventListener('timeupdate', updatePreviewScale);
sourcePreview.addEventListener('play', updatePreviewScale);
sourcePreview.addEventListener('error', () => {
    if (filePicker.files?.[0]) setStatus(t('invalidVideo'), 'error');
});

function handleAudioSelection() {
    const file = audioPicker.files?.[0];
    if (!file) {
        $('audio-options').hidden = true;
        $('audio-preview').removeAttribute('src');
        setFileName('audio-file-name', null, 'optionalAudio');
        if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
        audioObjectUrl = null;
        resetOutput();
        return;
    }
    if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
    audioObjectUrl = URL.createObjectURL(file);
    $('audio-preview').src = audioObjectUrl;
    $('audio-options').hidden = false;
    setFileName('audio-file-name', file, 'optionalAudio');
    resetOutput();
}
audioPicker.addEventListener('change', handleAudioSelection);

function setImageSelection(type, file) {
    const isCover = type === 'cover';
    const preview = $(isCover ? 'cover-preview' : 'end-preview');
    const placeholder = $(isCover ? 'cover-placeholder' : 'end-placeholder');
    const picker = $(isCover ? 'cover-picker' : 'end-picker');
    const removeButton = $(isCover ? 'remove-cover' : 'remove-end');
        if (isCover && coverObjectUrl) URL.revokeObjectURL(coverObjectUrl);
    if (!isCover && endObjectUrl) URL.revokeObjectURL(endObjectUrl);
    if (!file) {
        if (isCover) coverObjectUrl = null;
        else endObjectUrl = null;
        preview.removeAttribute('src');
        preview.hidden = true;
        placeholder.hidden = false;
        removeButton.disabled = true;
        picker.value = '';
        resetOutput();
        return;
    }
    const url = URL.createObjectURL(file);
    if (isCover) coverObjectUrl = url;
    else endObjectUrl = url;
    preview.src = url;
    preview.hidden = false;
    placeholder.hidden = true;
    removeButton.disabled = false;
    resetOutput();
}

$('cover-picker').addEventListener('change', (event) => setImageSelection('cover', event.target.files?.[0] || null));
$('end-picker').addEventListener('change', (event) => setImageSelection('end', event.target.files?.[0] || null));
$('remove-cover').addEventListener('click', () => setImageSelection('cover', null));
$('remove-end').addEventListener('click', () => setImageSelection('end', null));

document.querySelectorAll('input[name="mode"]').forEach((input) => input.addEventListener('change', setModeOptions));
document.querySelectorAll('input[type="range"]').forEach((input) => input.addEventListener('input', updateRangeOutputs));
['random-h', 'random-v', 'bounce-h-style', 'bounce-v-style', 'bounce-h-speed', 'bounce-v-speed', 'hide-delay'].forEach((id) => $(id).addEventListener('input', updatePreviewScale));
$('language').addEventListener('change', (event) => applyLanguage(event.target.value));

async function createStillFrame(file, width, height, fitMode) {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#000000';
    context.fillRect(0, 0, width, height);
    const scale = fitMode === 'contain'
        ? Math.min(width / bitmap.width, height / bitmap.height)
        : Math.max(width / bitmap.width, height / bitmap.height);
    const drawWidth = bitmap.width * scale;
    const drawHeight = bitmap.height * scale;
    const x = (width - drawWidth) / 2;
    const y = (height - drawHeight) / 2;
    context.drawImage(bitmap, x, y, drawWidth, drawHeight);
    bitmap.close?.();
    const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Image conversion failed')), 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
}

function frameName(number) {
    return `${String(number).padStart(6, '0')}.png`;
}

async function getFrameCount() {
    let count = 0;
    while (true) {
        try {
            ffmpeg.FS('readFile', frameName(count + 1));
            count++;
        } catch {
            break;
        }
    }
    return count;
}

async function insertStillFrames(file, duration, fitMode, position, width, height) {
    if (!file) return 0;
    const still = await createStillFrame(file, width, height, fitMode);
    const count = Math.max(1, Math.round(duration * sourceFps));
    if (position === 'start') {
        for (let index = sourceFrameCount; index >= 1; index--) {
            const bytes = ffmpeg.FS('readFile', frameName(index));
            ffmpeg.FS('writeFile', frameName(index + count), bytes);
            ffmpeg.FS('unlink', frameName(index));
        }
        for (let index = 1; index <= count; index++) ffmpeg.FS('writeFile', frameName(index), still);
    } else {
        const firstEndFrame = sourceFrameCount + coverFrameCount + 1;
        for (let index = 0; index < count; index++) ffmpeg.FS('writeFile', frameName(firstEndFrame + index), still);
    }
    return count;
}

async function recycleFFmpeg(nextWebmCount) {
    const files = [];
    const preserve = (filename) => {
        try {
            files.push([filename, ffmpeg.FS('readFile', filename)]);
        } catch {}
    };
    preserve('input.avi');
    if (extraAudioFilename) preserve(extraAudioFilename);
    for (let index = 1; index <= sourceFrameCount + coverFrameCount + endFrameCount; index++) preserve(frameName(index));
    for (let index = 0; index < nextWebmCount; index++) preserve(`${index}.webm`);
    try { ffmpeg.exit(); } catch {}
    ffmpeg = createFFmpeg({ ...FFMPEG_OPTIONS });
    await ffmpeg.load();
    files.forEach(([filename, bytes]) => ffmpeg.FS('writeFile', filename, bytes));
}

async function makeWebmPart(inputFrames, webmCount, targetFps) {
    if (!inputFrames.length) return;
    const concatText = inputFrames.map((filename) => `file ${filename}`).join('\n') + '\n';
    ffmpeg.FS('writeFile', 'concat.txt', new TextEncoder().encode(concatText));
    await ffmpeg.run(
        '-y', '-f', 'concat', '-safe', '0', '-i', 'concat.txt',
        '-vf', `settb=AVTB,setpts=N/${sourceFps}/TB,fps=${targetFps}`,
        '-pix_fmt', 'yuv420p', '-crf', String(numericValue('crf', 36, 18, 55)), '-r', String(targetFps), '-an', `${webmCount}.webm`
    );
    if ((webmCount + 1) % 10 === 0) await recycleFFmpeg(webmCount + 1);
}

function getResizeArguments(frame) {
    if (currentMode === 'trim') {
        const fuzz = numericValue('trim-fuzz', 0, 0, 20);
        return ['convert', 'in.png', '-fuzz', `${fuzz}%`, '-trim', '-shave', '1x1', '+repage', '-set', 'filename:mysize', '%wx%h', '%[filename:mysize]'];
    }
    const size = getFrameSize(frame);
    if (currentMode === 'hide') {
        return [
            'convert', 'in.png', '-resize', `100%x${Math.max(0.1, size.vertical).toFixed(2)}%!`,
            '-background', '#000000', '-gravity', 'center', '-extent', `${sourceWidth}x${sourceHeight}`,
            '-alpha', 'remove', '-alpha', 'off', '-set', 'filename:mysize', '%wx%h', '%[filename:mysize]'
        ];
    }
    return ['convert', 'in.png', '-resize', `${size.horizontal}%x${size.vertical}%`, '-set', 'filename:mysize', '%wx%h', '%[filename:mysize]'];
}

function parseFpsAndAudio(logText) {
    const fpsMatches = [...logText.matchAll(/(?:^|[\s,])(\d+(?:\.\d+)?)\s*fps\b/gm)];
    if (fpsMatches.length) {
        const parsed = Number(fpsMatches[0][1]);
        if (Number.isFinite(parsed) && parsed > 0 && parsed <= 240) sourceFps = parsed;
    }
    sourceHasAudio = /\bAudio:/i.test(logText);
    sourceFps = Math.max(1, Math.min(120, sourceFps || 30));
}

async function inspectInput() {
    let logText = '';
    ffmpeg.setLogger(({ type, message }) => {
        if (type === 'fferr') logText += `${message}\n`;
    });
    try { await ffmpeg.run('-i', 'input.avi'); } catch {}
    ffmpeg.setLogger(() => {});
    parseFpsAndAudio(logText);
}

function buildAudioFilter(gain, fadeSeconds, delayMs, duration) {
    const filters = [];
    if (delayMs > 0) filters.push(`adelay=${delayMs}|${delayMs}`);
    if (gain !== 1) filters.push(`volume=${gain.toFixed(2)}`);
    if (fadeSeconds > 0 && duration > fadeSeconds) filters.push(`afade=t=out:st=${(duration - fadeSeconds).toFixed(3)}:d=${fadeSeconds}`);
    filters.push('alimiter=limit=0.98');
    return filters.join(',');
}

async function muxFinalVideo(targetFps) {
    const parts = [];
    for (let index = 0; index < webmParts; index++) parts.push(`file ${index}.webm`);
    ffmpeg.FS('writeFile', 'concat.txt', new TextEncoder().encode(parts.join('\n') + '\n'));
    await ffmpeg.run('-y', '-f', 'concat', '-safe', '0', '-i', 'concat.txt', '-c', 'copy', 'vid.webm');

    const gain = numericValue('volume-boost', 100, 50, 500) / 100;
    const fadeSeconds = numericValue('audio-fade', 0, 0, 5);
    const delayMs = coverFrameCount > 0 && !audioPicker.files?.[0] ? Math.round((coverFrameCount / sourceFps) * 1000) : 0;
    const duration = outputDuration;
    const args = ['-y', '-i', 'vid.webm', '-i', 'input.avi'];
    if (extraAudioFilename) args.push('-i', extraAudioFilename);
    args.push('-map', '0:v:0', '-c:v', 'copy', '-t', duration.toFixed(3));

    if (extraAudioFilename && $('audio-mode').value === 'mix' && sourceHasAudio) {
        const originalDelay = coverFrameCount > 0 ? Math.round((coverFrameCount / sourceFps) * 1000) : 0;
        const mixFilter = `[1:a]${originalDelay ? `adelay=${originalDelay}|${originalDelay},` : ''}anull[original];[2:a]anull[extra];[original][extra]amix=inputs=2:duration=longest:dropout_transition=2,${gain !== 1 ? `volume=${gain.toFixed(2)},` : ''}${fadeSeconds > 0 && duration > fadeSeconds ? `afade=t=out:st=${(duration - fadeSeconds).toFixed(3)}:d=${fadeSeconds},` : ''}alimiter=limit=0.98[aout]`;
        args.push('-filter_complex', mixFilter, '-map', '[aout]');
    } else if (extraAudioFilename) {
        if ($('audio-mode').value === 'mix' && !sourceHasAudio) setStatus(t('mixFallback'));
        args.push('-map', '2:a:0', '-af', buildAudioFilter(gain, fadeSeconds, 0, duration));
    } else if (sourceHasAudio) {
        const filters = buildAudioFilter(gain, fadeSeconds, delayMs, duration);
        if (gain !== 1 || fadeSeconds > 0 || delayMs > 0) args.push('-af', filters);
        args.push('-map', '1:a:0');
    }

    args.push('-metadata', 'title=WeirdM', 'out.webm');
    await ffmpeg.run(...args);
    return ffmpeg.FS('readFile', 'out.webm');
}

let webmParts = 0;
function clearWorkspace() {
    const entries = ffmpeg.FS('readdir', '/');
    const workFile = /^(?:input\.avi|concat\.txt|vid\.webm|out\.webm|\d+\.webm|\d{6}\.png|extra-audio\.[a-z0-9]+)$/i;
    entries.forEach((entry) => {
        if (workFile.test(entry)) {
            try { ffmpeg.FS('unlink', entry); } catch {}
        }
    });
}

async function makeVideo(file) {
    setProgress(1, t('statusLoading'));
    if (typeof createFFmpeg !== 'function') throw new Error(t('engineError'));
    if (!ffmpeg) ffmpeg = createFFmpeg({ ...FFMPEG_OPTIONS });
    if (!ffmpeg.isLoaded()) {
        try {
            await ffmpeg.load();
        } catch (error) {
            throw new Error(`${t('engineLoadError')}${error?.message || error}`);
        }
    }
    clearWorkspace();
    sourceFps = 30;
    sourceHasAudio = false;
    sourceFrameCount = 0;
    coverFrameCount = 0;
    endFrameCount = 0;
    ffmpeg.FS('writeFile', 'input.avi', file);
    setProgress(4, t('statusReading'));
    await inspectInput();
    const requestedFps = $('fps-select').value;
    outputFps = requestedFps === 'source' ? sourceFps : Number(requestedFps);
    if (!Number.isFinite(outputFps) || outputFps < 1) outputFps = sourceFps;

    if (audioPicker.files?.[0]) {
        const extension = (audioPicker.files[0].name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
        extraAudioFilename = `extra-audio.${extension}`;
        ffmpeg.FS('writeFile', extraAudioFilename, new Uint8Array(await audioPicker.files[0].arrayBuffer()));
    } else {
        extraAudioFilename = null;
    }

    setProgress(8, t('extractingFrames'));
    await ffmpeg.run('-y', '-i', 'input.avi', '%06d.png');
    sourceFrameCount = await getFrameCount();
    if (!sourceFrameCount) throw new Error(t('invalidVideo'));
    const width = sourcePreview.videoWidth || 1280;
    const height = sourcePreview.videoHeight || 720;
    sourceWidth = width;
    sourceHeight = height;
    coverFrameCount = await insertStillFrames(
        $('cover-picker').files?.[0], numericValue('cover-duration', 2, 0.5, 15), $('cover-fit').value, 'start', width, height
    );
    endFrameCount = await insertStillFrames(
        $('end-picker').files?.[0], numericValue('end-duration', 3, 0.5, 15), $('end-fit').value, 'end', width, height
    );
    const totalFrames = sourceFrameCount + coverFrameCount + endFrameCount;
    outputDuration = totalFrames / sourceFps;
    setProgress(12, formatText('statusFrames', { count: totalFrames }));

    let lastSize = null;
    let inputFrames = [];
    webmParts = 0;
    for (let frame = 1; frame <= totalFrames; frame++) {
        const filename = frameName(frame);
        const inputFrame = ffmpeg.FS('readFile', filename);
        const result = await Magick.Call([{ name: 'in.png', content: inputFrame }], getResizeArguments(frame));
        if (!result?.length || !result[0]?.buffer) throw new Error(t('magickError'));
        const size = result[0].name;
        ffmpeg.FS('writeFile', filename, result[0].buffer);
        if (lastSize !== null && lastSize !== size) {
            await makeWebmPart(inputFrames, webmParts, outputFps);
            webmParts++;
            inputFrames = [];
        }
        lastSize = size;
        inputFrames.push(filename);
        if (frame % 2 === 0 || frame === totalFrames) {
            setProgress(12 + Math.floor((frame / totalFrames) * 72), formatText('statusEffects', { current: frame, total: totalFrames }));
        }
    }
    if (inputFrames.length) {
        await makeWebmPart(inputFrames, webmParts, outputFps);
        webmParts++;
    }

    setProgress(88, t('statusEncode'));
    setProgress(92, t('statusMux'));
    const finalVideo = await muxFinalVideo(outputFps);
    setProgress(100, t('statusReady'));
    return finalVideo;
}

function getVideoEngineEnvironmentError() {
    if (!window.isSecureContext) return t('isolationError');
    if (window.crossOriginIsolated !== true || typeof SharedArrayBuffer === 'undefined') return t('isolationError');
    return '';
}

function outputFileName() {
    const name = $('filename').value.trim().replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'weirdm-video';
    return `${name}.webm`;
}

async function startProcessing() {
    if (isProcessing) return;
    const environmentError = getVideoEngineEnvironmentError();
    if (environmentError) {
        setStatus(environmentError, 'error');
        return;
    }
    const videoFile = filePicker.files?.[0];
    if (!videoFile) {
        setStatus(t('chooseVideoError'), 'error');
        filePicker.focus();
        return;
    }
    if (typeof createFFmpeg !== 'function' || typeof createImageBitmap !== 'function') {
        setStatus(t('engineError'), 'error');
        return;
    }
    if (!window.Magick?.Call) {
        setStatus(t('magickError'), 'error');
        return;
    }

    isProcessing = true;
    resetOutput();
    startButton.disabled = true;
    startButton.querySelector('[data-i18n="createVideo"]').textContent = t('processingText');
    downloadButton.hidden = true;
    setStatus(t('processingText'));
    progressBar.style.width = '0%';
    progressPercent.textContent = '0%';
    try {
        const final = await makeVideo(new Uint8Array(await videoFile.arrayBuffer()));
        if (outputObjectUrl) URL.revokeObjectURL(outputObjectUrl);
        const blob = new Blob([final], { type: 'video/webm' });
        outputObjectUrl = URL.createObjectURL(blob);
        outputPreview.src = outputObjectUrl;
        outputPreview.load();
        $('output-empty').hidden = true;
        $('output-meta').textContent = formatText('outputMeta', { duration: formatDuration(outputDuration) });
        downloadButton.href = outputObjectUrl;
        downloadButton.download = outputFileName();
        downloadButton.hidden = false;
        setStatus(t('exportDone'), 'success');
    } catch (error) {
        console.error(error);
        const message = error?.message || String(error);
        setStatus(`${t('processingError')}${message}`, 'error');
    } finally {
        isProcessing = false;
        startButton.disabled = false;
        startButton.querySelector('[data-i18n="createVideo"]').textContent = t('createVideo');
    }
}

startButton.addEventListener('click', startProcessing);

applyLanguage('es');
setModeOptions();
updateRangeOutputs();
setStatus(getVideoEngineEnvironmentError() || t('readyStatus'), getVideoEngineEnvironmentError() ? 'error' : '');
