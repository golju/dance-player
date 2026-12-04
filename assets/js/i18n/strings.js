/**
 * UI copy: en / el / ru (same pattern as lady-justice).
 */
export const STRINGS = {
  en: {
    lyrics_title: 'Lyrics',
    projects_title: 'Choreographies',
    projects_choose: 'Choose a project',
    lyrics_add: 'Add lyrics (.lrc)',
    lyrics_change: 'Change lyrics',
    lyrics_remove: 'Remove',
    lyrics_browse: 'Browse lyrics',
    lyrics_collapse: 'Compact view',
    lyrics_file_menu: 'Lyrics file',
    lyrics_follow: 'Back to current line',
    lyrics_invalid: 'Could not read timed lines. Choose a .lrc file with timestamps.',
    lyrics_too_large: 'This .lrc file is too large (96 KB max).',
    meta_title: 'Dance Player — for classes',
    meta_description:
      'Pick a local audio file, optional start timer, and start from a fixed second.',
    app_short_title: 'Dance Player',

    brand_name: 'Dance Player',

    lang_aria: 'Language',

    field_track: 'Track',
    pick_file: 'Change',
    pick_file_aria: 'Choose audio file',
    pick_file_button_aria: 'Change track file',
    track_none: 'No file chosen',
    track_meta_idle: '\u2014',
    track_meta_loading: 'Loading\u2026',
    track_panel_aria: 'Track player',

    seek_back_short: '-5',
    seek_fwd_short: '+5',
    seek_back_aria: 'Rewind 5 seconds',
    seek_fwd_aria: 'Forward 5 seconds',

    field_start_sec: 'Start time',
    start_short_label: 'Start',
    btn_set_current: 'Set current',
    btn_set_current_aria: 'Set start time to current playback position',

    start_manual_input_title:
      'Type digits (145 → 1:45), total seconds (90), or m:ss. Done/Enter applies; Esc cancels.',

    delay_label_title: 'Timer before track',
    delay_short_label: 'Timer',
    delay_none: 'none',
    delay_sec_unit: 'sec',
    delay_chip_3: '3s',
    delay_chip_5: '5s',
    delay_chip_8: '8s',
    delay_chip_10: '10s',
    delay_sound: 'Sound',
    delay_sound_aria: 'Countdown sound',

    range_label_max: '10 sec',

    btn_play: 'Play',
    btn_pause: 'Pause',
    btn_stop: 'Stop',
    btn_play_countdown_aria: 'Start with timer',
    btn_play_countdown_aria_with_seconds: 'Start after {seconds} seconds',
    btn_move_to_start: 'Start',
    btn_move_to_start_aria: 'Move playhead to start time {time}',
    btn_go_to_start_aria: 'Go to {time}',

    transport_track_aria: 'Position in track',
    transport_time_of: 'of',

    hint_countdown: 'After you start — countdown',
    countdown_starting_in: 'Starting in',
    countdown_seconds_label: 'seconds',
    countdown_will_start_prefix: 'Will start from',
  },

  el: {
    lyrics_title: 'Στίχοι',
    projects_title: 'Χορογραφίες',
    projects_choose: 'Επίλεξε χορογραφία',
    lyrics_add: 'Προσθήκη στίχων (.lrc)',
    lyrics_change: 'Αλλαγή στίχων',
    lyrics_remove: 'Αφαίρεση',
    lyrics_browse: 'Περιήγηση στους στίχους',
    lyrics_collapse: 'Σύμπτυξη',
    lyrics_file_menu: 'Αρχείο στίχων',
    lyrics_follow: 'Πίσω στον τρέχοντα στίχο',
    lyrics_invalid: 'Δεν βρέθηκαν χρονισμένοι στίχοι. Επίλεξε αρχείο .lrc με χρονικές σημάνσεις.',
    lyrics_too_large: 'Το αρχείο .lrc είναι πολύ μεγάλο (έως 96 KB).',
    meta_title: 'Dance Player — για μαθήματα',
    meta_description:
      'Τοπικό αρχείο ήχου, καθυστέρηση πριν την εκκίνηση και σταθερό δευτερόλεπτο έναρξης.',
    app_short_title: 'Dance Player',

    brand_name: 'Dance Player',

    lang_aria: 'Γλώσσα',

    field_track: 'Κομμάτι',
    pick_file: 'Αλλαγή',
    pick_file_aria: 'Επιλογή αρχείου ήχου',
    pick_file_button_aria: 'Αλλαγή αρχείου κομματιού',
    track_none: 'Δεν έχει επιλεγεί αρχείο',
    track_meta_idle: '\u2014',
    track_meta_loading: 'Φόρτωση\u2026',
    track_panel_aria: 'Αναπαραγωγέας κομματιού',

    seek_back_short: '-5',
    seek_fwd_short: '+5',
    seek_back_aria: 'Μετάβαση 5 δευτ. πίσω',
    seek_fwd_aria: 'Μετάβαση 5 δευτ. μπροστά',

    field_start_sec: 'Ώρα έναρξης',
    start_short_label: 'Έναρξη',
    btn_set_current: 'Τρέχον',
    btn_set_current_aria: 'Ορισμός έναρξης στην τρέχουσα θέση αναπαραγωγής',

    start_manual_input_title:
      'Ψηφία (145 → 1:45), συνολικά δευτ. (90) ή λ:δδ. Done/Enter εφαρμογή· Esc ακύρωση.',

    delay_label_title: 'Μετρητής πριν το κομμάτι',
    delay_short_label: 'Μετρητής',
    delay_none: 'όχι',
    delay_sec_unit: 'δευτ.',
    delay_chip_3: '3δ',
    delay_chip_5: '5δ',
    delay_chip_8: '8δ',
    delay_chip_10: '10δ',
    delay_sound: 'Ήχος',
    delay_sound_aria: 'Ήχος αντίστροφης μέτρησης',

    range_label_max: '10 δευτ.',

    btn_play: 'Αναπαραγωγή',
    btn_pause: 'Παύση',
    btn_stop: 'Διακοπή',
    btn_play_countdown_aria: 'Έναρξη με μετρητή',
    btn_play_countdown_aria_with_seconds: 'Έναρξη σε {seconds} δευτερόλεπτα',
    btn_move_to_start: 'Έναρξη',
    btn_move_to_start_aria: 'Μετάβαση στον χρόνο έναρξης {time}',
    btn_go_to_start_aria: 'Μετάβαση στο {time}',

    transport_track_aria: 'Θέση στο κομμάτι',
    transport_time_of: 'από',

    hint_countdown: 'Μετά την εκκίνηση — αντίστροφη μέτρηση',
    countdown_starting_in: 'Ξεκινά σε',
    countdown_seconds_label: 'δευτερόλεπτα',
    countdown_will_start_prefix: 'Θα ξεκινήσει από',
  },

  ru: {
    lyrics_title: 'Текст песни',
    projects_title: 'Хореографии',
    projects_choose: 'Выбрать проект',
    lyrics_add: 'Добавить текст (.lrc)',
    lyrics_change: 'Заменить текст',
    lyrics_remove: 'Убрать',
    lyrics_browse: 'Весь текст',
    lyrics_collapse: 'Свернуть',
    lyrics_file_menu: 'Файл текста',
    lyrics_follow: 'К текущей строке',
    lyrics_invalid: 'Не удалось найти строки с таймкодами. Выбери файл .lrc.',
    lyrics_too_large: 'Файл .lrc слишком большой (максимум 96 КБ).',
    meta_title: 'Dance Player — для занятий',
    meta_description:
      'Выбор аудиофайла, пауза перед стартом и фиксированная секунда начала.',
    app_short_title: 'Dance Player',

    brand_name: 'Dance Player',

    lang_aria: 'Язык',

    field_track: 'Трек',
    pick_file: 'Сменить',
    pick_file_aria: 'Выбрать аудиофайл',
    pick_file_button_aria: 'Другой файл трека',
    track_none: 'Файл не выбран',
    track_meta_idle: '\u2014',
    track_meta_loading: 'Загрузка\u2026',
    track_panel_aria: 'Плеер трека',

    seek_back_short: '-5',
    seek_fwd_short: '+5',
    seek_back_aria: 'На 5 секунд назад',
    seek_fwd_aria: 'На 5 секунд вперёд',

    field_start_sec: 'Время старта',
    start_short_label: 'Старт',
    btn_set_current: 'Как сейчас',
    btn_set_current_aria: 'Подставить текущую позицию воспроизведения как время старта',

    start_manual_input_title:
      'Цифры (145 → 1:45), секунды целиком (90) или м:сс. Готово/Enter — применить, Esc — отмена.',

    delay_label_title: 'Пауза перед треком',
    delay_short_label: 'Таймер',
    delay_none: 'нет',
    delay_sec_unit: 'сек',
    delay_chip_3: '3 с',
    delay_chip_5: '5 с',
    delay_chip_8: '8 с',
    delay_chip_10: '10 с',
    delay_sound: 'Звук',
    delay_sound_aria: 'Звук обратного отсчёта',

    range_label_max: '10 сек',

    btn_play: 'Играть',
    btn_pause: 'Пауза',
    btn_stop: 'Стоп',
    btn_play_countdown_aria: 'Запустить с таймером',
    btn_play_countdown_aria_with_seconds: 'Запустить через {seconds} секунд',
    btn_move_to_start: 'Старт',
    btn_move_to_start_aria: 'Перейти к времени старта {time}',
    btn_go_to_start_aria: 'Перейти к {time}',

    transport_track_aria: 'Позиция в треке',
    transport_time_of: 'из',

    hint_countdown: 'После запуска — обратный отсчёт',
    countdown_starting_in: 'Старт через',
    countdown_seconds_label: 'секунд',
    countdown_will_start_prefix: 'Воспроизведение с',
  },
};
