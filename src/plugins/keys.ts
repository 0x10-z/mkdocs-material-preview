/**
 * Key names for the `++ctrl+alt+del++` syntax.
 *
 * Names, labels and aliases come from the English key map of PyMdown Extensions
 * (https://github.com/facelessuser/pymdown-extensions, MIT License,
 * Copyright (c) 2014 - 2026 Isaac Muse).
 */

const LABELS = new Map(Object.entries({
    space: 'Space', backslash: '\\', bar: '|', 'brace-left': '{', 'brace-right': '}', 'bracket-left': '[',
    'bracket-right': ']', colon: ':', comma: ',', 'double-quote': '"', equal: '=', exclam: '!', grave: '`',
    greater: '>', less: '<', minus: '-', period: '.', plus: '+', question: '?', semicolon: ';',
    'single-quote': '\'', slash: '/', tilde: '~', underscore: '_', 'arrow-up': 'Up', 'arrow-down': 'Down',
    'arrow-left': 'Left', 'arrow-right': 'Right', 'page-up': 'Page Up', 'page-down': 'Page Down',
    home: 'Home', end: 'End', backspace: 'Backspace', delete: 'Del', insert: 'Ins', tab: 'Tab',
    break: 'Break', 'caps-lock': 'Caps Lock', clear: 'Clear', eject: 'Eject', enter: 'Enter', escape: 'Esc',
    help: 'Help', 'print-screen': 'Print Screen', 'scroll-lock': 'Scroll Lock', num0: 'Num 0', num1: 'Num 1',
    num2: 'Num 2', num3: 'Num 3', num4: 'Num 4', num5: 'Num 5', num6: 'Num 6', num7: 'Num 7', num8: 'Num 8',
    num9: 'Num 9', 'num-asterisk': 'Num *', 'num-clear': 'Num Clear', 'num-delete': 'Num Del',
    'num-equal': 'Num =', 'num-lock': 'Num Lock', 'num-minus': 'Num -', 'num-plus': 'Num +',
    'num-separator': 'Num .', 'num-slash': 'Num /', 'num-enter': 'Num Enter', alt: 'Alt',
    'alt-graph': 'AltGr', command: 'Cmd', control: 'Ctrl', function: 'Fn', 'left-alt': 'Left Alt',
    'left-command': 'Left Command', 'left-control': 'Left Ctrl', 'left-meta': 'Left Meta',
    'left-option': 'Left Option', 'left-shift': 'Left Shift', 'left-super': 'Left Super',
    'left-windows': 'Left Win', meta: 'Meta', option: 'Option', 'right-alt': 'Right Alt',
    'right-command': 'Right Command', 'right-control': 'Right Ctrl', 'right-meta': 'Right Meta',
    'right-option': 'Right Option', 'right-shift': 'Right Shift', 'right-super': 'Right Super',
    'right-windows': 'Right Win', shift: 'Shift', super: 'Super', windows: 'Win', backtab: 'Back Tab',
    'browser-back': 'Browser Back', 'browser-favorites': 'Browser Favorites',
    'browser-forward': 'Browser Forward', 'browser-home': 'Browser Home',
    'browser-refresh': 'Browser Refresh', 'browser-search': 'Browser Search', 'browser-stop': 'Browser Stop',
    'context-menu': 'Menu', copy: 'Copy', mail: 'Mail', media: 'Media', 'media-next-track': 'Next Track',
    'media-pause': 'Pause', 'media-play': 'Play', 'media-play-pause': 'Play/Pause',
    'media-prev-track': 'Previous Track', 'media-stop': 'Stop', print: 'Print', reset: 'Reset',
    select: 'Select', sleep: 'Sleep', 'volume-down': 'Volume Down', 'volume-mute': 'Mute',
    'volume-up': 'Volume Up', zoom: 'Zoom', power: 'Power', fingerprint: 'Fingerprint',
    'left-button': 'Left Button', 'middle-button': 'Middle Button', 'right-button': 'Right Button',
    'x-button1': 'X Button 1', 'x-button2': 'X Button 2',
}));

const ALIASES = new Map(Object.entries({
    add: 'num-plus', altgr: 'alt-graph', apps: 'context-menu', back: 'backspace', bksp: 'backspace',
    bktab: 'backtab', cancel: 'break', capital: 'caps-lock', 'close-brace': 'brace-right',
    'close-bracket': 'bracket-right', clr: 'clear', cmd: 'command', cplk: 'caps-lock', ctrl: 'control',
    dblquote: 'double-quote', decimal: 'num-separator', del: 'delete', divide: 'num-slash',
    down: 'arrow-down', esc: 'escape', return: 'enter', exclamation: 'exclam', favorites: 'browser-favorites',
    fn: 'function', forward: 'browser-forward', 'grave-accent': 'grave', 'greater-than': 'greater',
    gt: 'greater', hyphen: 'minus', ins: 'insert', lalt: 'left-alt', 'launch-mail': 'mail',
    'launch-media': 'media', lbutton: 'left-button', lcmd: 'left-command', lcommand: 'left-command',
    lcontrol: 'left-control', lctrl: 'left-control', left: 'arrow-left', 'left-cmd': 'left-command',
    'left-ctrl': 'left-control', lopt: 'left-option', loption: 'left-option', 'left-opt': 'left-option',
    'left-win': 'left-windows', 'less-than': 'less', lmeta: 'left-meta', lshift: 'left-shift',
    lsuper: 'left-super', lt: 'less', lwin: 'left-windows', lwindows: 'left-windows',
    mbutton: 'middle-button', menu: 'context-menu', multiply: 'num-asterisk', mute: 'volume-mute',
    next: 'page-down', 'next-track': 'media-next-track', 'num-del': 'num-delete', numlk: 'num-lock',
    'open-brace': 'brace-left', 'open-bracket': 'bracket-left', opt: 'option', 'page-dn': 'page-down',
    pause: 'media-pause', 'pg-dn': 'page-down', 'pg-up': 'page-up', pipe: 'bar', play: 'media-play',
    'play-pause': 'media-play-pause', 'prev-track': 'media-prev-track', prior: 'page-up',
    prtsc: 'print-screen', 'question-mark': 'question', ralt: 'right-alt', rbutton: 'right-button',
    rcontrol: 'right-control', rcmd: 'right-command', rcommand: 'right-command', rctrl: 'right-control',
    refresh: 'browser-refresh', right: 'arrow-right', 'right-cmd': 'right-command',
    'right-ctrl': 'right-control', 'right-opt': 'right-option', 'right-win': 'right-windows',
    rmeta: 'right-meta', ropt: 'right-option', roption: 'right-option', rshift: 'right-shift',
    rsuper: 'right-super', rwin: 'right-windows', rwindows: 'right-windows', scroll: 'scroll-lock',
    search: 'browser-search', separator: 'num-separator', spc: 'space', stop: 'media-stop',
    subtract: 'num-minus', tabulator: 'tab', up: 'arrow-up', 'vol-down': 'volume-down',
    'vol-mute': 'volume-mute', 'vol-up': 'volume-up', win: 'windows', xbutton1: 'x-button1',
    xbutton2: 'x-button2',
}));

export interface Key {
    /** Canonical name, or an empty string for custom quoted keys. */
    name: string;
    label: string;
}

/** Resolves a key as written in Markdown, or returns null if it is unknown. */
export function resolveKey(source: string): Key | null {
    if (source.startsWith('"')) return { name: '', label: source.slice(1, -1) };

    const lower = source.toLowerCase();
    const name = ALIASES.get(lower) ?? lower;
    if (/^(?:[0-9a-z]|f(?:[1-9]|1\d|2[0-4]))$/.test(name)) return { name, label: name.toUpperCase() };
    const label = LABELS.get(name);
    return label === undefined ? null : { name, label };
}
