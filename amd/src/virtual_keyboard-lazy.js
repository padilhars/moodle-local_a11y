// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * On-screen QWERTY keyboard (with pt-BR accents) that types into whichever
 * text field is focused, ported from VirtualKeyboard in
 * _design-reference/a11y-features.jsx. Built directly in JS rather than
 * from templates/virtual_keyboard.mustache - see DECISIONS.md - since it is
 * purely client-driven (never server-rendered for no-FOUC like the
 * FAB/panel) and rebuilding the shift-state rows is simpler as plain DOM.
 * Also lifts the FAB/panel out of the way while shown (liftBottom in the
 * prototype).
 *
 * @module     local_a11y/virtual_keyboard-lazy
 * @description On-screen QWERTY keyboard that types into the focused text field.
 * @author     Rodrigo Padilha Silveira <padilhars@gmail.com>
 * @author     Jerônimo Medina Madruga <jeronimo.madruga@gmail.com>
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @version    0.1.0
 * @since      0.1.0
 */

import {getString} from 'core/str';
import FabLift from 'local_a11y/fab_lift';

const LETTER_ROWS = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];
const ACCENTS = ['á', 'é', 'í', 'ó', 'ú', 'ã', 'õ', 'ç', 'â', 'ê'];
const LIFT_PX = 248;

let container = null;
let target = null;
let shift = false;
let onFocusIn = null;
let onBlur = null;
let onModalShown = null;

/**
 * Whether an element is a plain text-like input/textarea the keyboard can
 * type into (never the plugin's own chrome).
 *
 * @param {HTMLElement} el The element to check.
 * @return {Boolean} True if the element accepts typed text input.
 */
const isEditable = (el) => {
    if (!el || (el.closest && el.closest('.local-a11y-root'))) {
        return false;
    }
    const tag = el.tagName;
    if (el.readOnly || el.disabled) {
        return false;
    }
    if (el.isContentEditable || tag === 'TEXTAREA') {
        return true;
    }
    if (tag === 'INPUT') {
        const type = (el.type || 'text').toLowerCase();
        return ['text', 'search', 'email', 'url', 'tel', 'password', 'number'].includes(type);
    }
    return false;
};

/**
 * Replace the selection of a field with `text` (or delete backwards). `refocus` is false
 * for keyboard/switch users, so focus stays on the key they are using.
 *
 * @param {HTMLElement} el The target field.
 * @param {String|null} text Text to insert, or null for Backspace.
 * @param {Boolean} refocus Whether to move focus back to the field.
 * @return {void}
 */
const editField = (el, text, refocus) => {
    if (!el || !el.isConnected) {
        return;
    }
    if (el.isContentEditable) {
        // The element may live in an editor iframe (TinyMCE): use its own document.
        const key = document.activeElement;
        el.focus();
        el.ownerDocument.execCommand(text === null ? 'delete' : 'insertText', false, text);
        if (!refocus && key) {
            key.focus();
        }
        return;
    }
    // Email and number fields expose no caret (null) and reject setting one.
    const hasCaret = el.selectionStart !== null;
    let start = hasCaret ? el.selectionStart : el.value.length;
    const end = hasCaret ? el.selectionEnd : el.value.length;
    if (text === null && start === end) {
        start = Math.max(0, start - 1);
    }
    const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    const previous = el.value;
    const next = previous.slice(0, start) + (text || '') + previous.slice(end);
    setter.call(el, next);
    if (next && !el.value) {
        // A number field blanks itself on a character it cannot hold.
        setter.call(el, previous);
        return;
    }
    if (hasCaret) {
        const pos = start + (text || '').length;
        el.setSelectionRange(pos, pos);
    }
    el.dispatchEvent(new Event('input', {bubbles: true}));
    if (refocus) {
        el.focus();
    }
};

/**
 * Enter: a new line in multi-line fields, otherwise submit the field's form.
 *
 * @param {HTMLElement} el The target field.
 * @param {Boolean} refocus Whether to move focus back to the field.
 * @return {void}
 */
const pressEnter = (el, refocus) => {
    if (el && el.tagName === 'INPUT') {
        if (el.form) {
            el.form.requestSubmit();
        }
        return;
    }
    editField(el, '\n', refocus);
};

/**
 * Build a single keyboard key <button>.
 *
 * @param {String} label The key's visible label.
 * @param {Object} opts Modifier flags.
 * @param {Boolean} [opts.wide] Adds the wide-key modifier class.
 * @param {Boolean} [opts.small] Adds the small-key modifier class.
 * @return {HTMLButtonElement} The created (not yet appended) key button.
 */
const makeKey = (label, opts = {}) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'local-a11y-vk__key';
    if (opts.wide) {
        btn.classList.add('local-a11y-vk__key--wide');
    }
    if (opts.small) {
        btn.classList.add('local-a11y-vk__key--small');
    }
    btn.textContent = label;
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    return btn;
};

/**
 * Rebuild the whole key grid (needed when shift toggles, since letters change case).
 *
 * @return {Promise<void>}
 */
const renderKeys = async() => {
    const rows = container.querySelector('[data-region="rows"]');
    const names = {
        shift: await getString('vk_shift', 'local_a11y'),
        backspace: await getString('vk_backspace', 'local_a11y'),
        enter: await getString('vk_enter', 'local_a11y'),
    };
    const spaceLabel = await getString('vk_space', 'local_a11y');
    if (!container) {
        return;
    }
    rows.innerHTML = '';

    LETTER_ROWS.forEach((row, ri) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'local-a11y-vk__row';

        if (ri === 2) {
            const shiftKey = makeKey('⇧', {wide: true});
            shiftKey.classList.toggle('local-a11y-vk__key--active', shift);
            shiftKey.setAttribute('aria-label', names.shift);
            shiftKey.setAttribute('aria-pressed', shift ? 'true' : 'false');
            shiftKey.addEventListener('click', () => {
                // Relabel in place: rebuilding the grid would drop keyboard focus.
                shift = !shift;
                shiftKey.classList.toggle('local-a11y-vk__key--active', shift);
                shiftKey.setAttribute('aria-pressed', shift ? 'true' : 'false');
                rows.querySelectorAll('[data-letter]').forEach((k) => {
                    k.textContent = shift ? k.dataset.letter.toUpperCase() : k.dataset.letter;
                });
            });
            rowEl.appendChild(shiftKey);
        }

        row.forEach((ch) => {
            const display = (ri === 0 || !shift) ? ch : ch.toUpperCase();
            const key = makeKey(display);
            if (ri > 0) {
                key.dataset.letter = ch;
            }
            key.addEventListener('click', (e) => editField(target, key.textContent, e.detail > 0));
            rowEl.appendChild(key);
        });

        if (ri === 2) {
            const backspace = makeKey('⌫', {wide: true});
            backspace.setAttribute('aria-label', names.backspace);
            backspace.addEventListener('click', (e) => editField(target, null, e.detail > 0));
            rowEl.appendChild(backspace);
        }

        rows.appendChild(rowEl);
    });

    const accentRow = document.createElement('div');
    accentRow.className = 'local-a11y-vk__row';
    ACCENTS.forEach((ch) => {
        const key = makeKey(shift ? ch.toUpperCase() : ch, {small: true});
        key.dataset.letter = ch;
        key.addEventListener('click', (e) => editField(target, key.textContent, e.detail > 0));
        accentRow.appendChild(key);
    });
    rows.appendChild(accentRow);

    const bottomRow = document.createElement('div');
    bottomRow.className = 'local-a11y-vk__row';
    const dot = makeKey('.', {wide: true});
    dot.addEventListener('click', (e) => editField(target, '.', e.detail > 0));
    const comma = makeKey(',', {wide: true});
    comma.addEventListener('click', (e) => editField(target, ',', e.detail > 0));
    const space = document.createElement('button');
    space.type = 'button';
    space.className = 'local-a11y-vk__space';
    space.textContent = spaceLabel;
    space.addEventListener('mousedown', (e) => e.preventDefault());
    space.addEventListener('click', (e) => editField(target, ' ', e.detail > 0));
    const enter = makeKey('⏎', {wide: true});
    enter.setAttribute('aria-label', names.enter);
    enter.addEventListener('click', (e) => pressEnter(target, e.detail > 0));
    bottomRow.append(dot, comma, space, enter);
    rows.appendChild(bottomRow);
};

/**
 * Update the "Typing into: ..." status line.
 *
 * @return {Promise<void>}
 */
const renderStatus = async() => {
    const label = container.querySelector('[data-region="target-label"]');
    if (!label) {
        return;
    }
    if (target) {
        label.textContent = target.getAttribute('aria-label') || target.placeholder || target.name
            || (await getString('vk_textfield', 'local_a11y'));
    } else {
        label.textContent = await getString('vk_none', 'local_a11y');
    }
};

/**
 * core/modal.js::calculateZIndex() (Moodle core) sets every new modal's
 * z-index to (highest currently-visible [role=dialog]/[role=menubar]/
 * .moodle-has-zindex element's z-index) + 2 - a deliberate "always on top"
 * escalation. templates/panel.mustache gives the a11y panel role="dialog"
 * (rightly - it needs that for accessibility) at z-index 99989, so any
 * Moodle modal opened while the panel happens to be open/visible (e.g.
 * "Add an activity or resource") escalates itself to ~99991: past the
 * panel *and* the FAB (99990), and - the actual bug report - past the
 * keyboard (99982, never itself part of that scan, so it can never win
 * the arms race on its own). That's a real problem for the keyboard
 * specifically: its whole purpose is typing into fields, including ones
 * inside that very modal - it needs to end up on top of whatever just
 * opened, not just have a big fixed number. core/modal:shown (dispatched
 * on the modal's own root element, bubbles) fires after Moodle finishes
 * that escalation, so re-reading the modal's resolved z-index then and
 * jumping one above it (inline style beats the CSS z-index:99982 rule)
 * keeps the keyboard on top of *any* Moodle modal shown while it's
 * active, however high core/modal.js decided to go.
 *
 * @param {CustomEvent} e core/modal:shown - e.target is the modal's root element.
 * @return {void}
 */
const raiseAboveModal = (e) => {
    if (!container || !e.target) {
        return;
    }
    const modalZ = parseInt(getComputedStyle(e.target).zIndex, 10) || 0;
    const currentZ = parseInt(getComputedStyle(container).zIndex, 10) || 0;
    if (modalZ >= currentZ) {
        container.style.zIndex = modalZ + 1;
    }
};

/**
 * Show the keyboard and start tracking focus. Idempotent.
 *
 * @return {Promise<void>}
 */
export const start = async() => {
    if (container) {
        return;
    }
    container = document.createElement('div');
    container.className = 'local-a11y-root local-a11y-vk';
    container.innerHTML = '<div class="local-a11y-vk__status">'
        + '<span class="local-a11y-vk__status-icon">'
        + '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" '
        + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01"/><path d="M10 8h.01"/>'
        + '<path d="M14 8h.01"/><path d="M18 8h.01"/><path d="M8 12h.01"/><path d="M12 12h.01"/>'
        + '<path d="M16 12h.01"/><path d="M7 16h10"/></svg></span>'
        + '<span data-region="target-label" class="local-a11y-vk__status-target"></span>'
        + '</div><div data-region="rows" class="local-a11y-vk__rows"></div>';
    container.setAttribute('role', 'group');
    document.body.appendChild(container);

    onFocusIn = (e) => {
        if (isEditable(e.target)) {
            target = e.target;
            renderStatus();
        }
    };
    document.addEventListener('focusin', onFocusIn, true);
    // Focus moving into an iframe never reaches focusin above; the window loses focus instead.
    onBlur = () => setTimeout(() => {
        const frame = document.activeElement;
        const body = frame && frame.tagName === 'IFRAME' && frame.contentDocument && frame.contentDocument.body;
        if (body && body.isContentEditable) {
            target = body;
            renderStatus();
        }
    });
    window.addEventListener('blur', onBlur);

    onModalShown = raiseAboveModal;
    document.addEventListener('core/modal:shown', onModalShown);

    if (!target) {
        target = document.querySelector('#page input[type="text"], #page input:not([type])');
    }

    FabLift.setLift('vk', LIFT_PX);
    await renderStatus();
    const groupName = await getString('opt_virtualkeyboard', 'local_a11y');
    if (container) {
        container.setAttribute('aria-label', groupName);
        await renderKeys();
    }
    if (container) {
        // The floating pills and the panel move up by this much (styles.css).
        document.documentElement.style.setProperty('--local-a11y-vk-h', `${container.offsetHeight}px`);
    }
};

/**
 * Hide the keyboard and stop tracking focus. Idempotent.
 *
 * @return {void}
 */
export const stop = () => {
    if (!container) {
        return;
    }
    document.removeEventListener('focusin', onFocusIn, true);
    window.removeEventListener('blur', onBlur);
    document.documentElement.style.removeProperty('--local-a11y-vk-h');
    document.removeEventListener('core/modal:shown', onModalShown);
    onModalShown = null;
    FabLift.setLift('vk', 0);
    container.remove();
    container = null;
    target = null;
    shift = false;
};

/**
 * Toggle the virtual keyboard on/off.
 *
 * @param {Boolean} active Whether the keyboard should be shown.
 * @return {Promise<void>|void}
 */
export const sync = (active) => (active ? start() : stop());

export default {start, stop, sync};
