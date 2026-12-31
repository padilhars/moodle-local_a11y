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
 * Magnifier: a circular lens that follows the pointer (or the keyboard) and magnifies the
 * #page content under it, images and tables included.
 *
 * Only what the lens can show is copied, never the whole page: the largest ancestor of the
 * element under the pointer that stays under MAX_NODES elements, plus its nearby siblings. So
 * the cost does not grow with the page. The copy sits inside empty shells of its real ancestors (display:contents), so the
 * theme's selectors and inherited styles still apply to it. See DECISIONS.md D116.
 *
 * Each frame writes two `transform` values: one moves the lens, one translates and scales the
 * copy so the point under the pointer stays in the centre of the lens.
 *
 * @module     local_a11y/magnifier-lazy
 * @description A circular lens that follows the pointer/keyboard and magnifies real #page content.
 * @author     Rodrigo Padilha Silveira <padilhars@gmail.com>
 * @author     Jerônimo Medina Madruga <jeronimo.madruga@gmail.com>
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @version    0.2.0
 * @since      0.1.0
 */

const LENS_SIZE = 220;
const LENS_RADIUS = LENS_SIZE / 2;
const ZOOM_LEVELS = [2, 3, 4];
const ZOOM_DEFAULT = 2;
const MOVE_STEP = 30;
// The most elements ever copied at once.
const MAX_NODES = 1500;
// Shortest interval between two copies caused by changes to the same block.
const REFRESH_MS = 250;

let active = false;
let lensEl = null;
let contentEl = null;
let zoom = ZOOM_DEFAULT;
let targetX = 0;
let targetY = 0;
let lastHit = null;
let blocks = [];
let dirty = false;
let copiedAt = 0;
let lastFilter = '';
let rafId = null;
let observer = null;
let onMouseMove = null;
let onKeyDown = null;
let onInput = null;

/**
 * Whether the focused element accepts text input, where the shortcuts must not interfere.
 *
 * @return {Boolean}
 */
const isTypingContext = () => {
    const el = document.activeElement;
    return Boolean(el) && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
};

/**
 * Keep the lens centre far enough from the edges for the whole circle to stay on screen.
 *
 * @param {Number} x The unclamped horizontal target.
 * @param {Number} y The unclamped vertical target.
 * @return {{x: Number, y: Number}} The clamped target.
 */
const clampTarget = (x, y) => ({
    x: Math.max(LENS_RADIUS, Math.min(window.innerWidth - LENS_RADIUS, x)),
    y: Math.max(LENS_RADIUS, Math.min(window.innerHeight - LENS_RADIUS, y)),
});

/**
 * Move the zoom level by one step, without wrapping.
 *
 * @param {Number} direction +1 to zoom in, -1 to zoom out.
 * @return {void}
 */
const zoomBy = (direction) => {
    const next = ZOOM_LEVELS.indexOf(zoom) + direction;
    zoom = ZOOM_LEVELS[Math.max(0, Math.min(ZOOM_LEVELS.length - 1, next))];
};

/**
 * The blocks to copy for a given element: its largest ancestor inside #page that is still
 * small, and the siblings of that ancestor close enough to show in the lens.
 *
 * @param {Element} hit An element inside #page.
 * @param {Element} page The #page element.
 * @return {Element[]} Consecutive siblings; empty if the element itself is too big to copy.
 */
const blocksFor = (hit, page) => {
    const size = (el) => el.getElementsByTagName('*').length + 1;
    if (size(hit) > MAX_NODES) {
        return [];
    }
    let el = hit;
    while (el !== page && el.parentElement !== page && size(el.parentElement) <= MAX_NODES) {
        el = el.parentElement;
    }
    const found = [el];
    if (el === page) {
        return found;
    }
    const rect = el.getBoundingClientRect();
    let budget = MAX_NODES - size(el);
    const take = (sibling, add) => {
        if (!sibling) {
            return false;
        }
        const other = sibling.getBoundingClientRect();
        budget -= size(sibling);
        if (budget < 0 || other.bottom < rect.top - LENS_RADIUS || other.top > rect.bottom + LENS_RADIUS) {
            return false;
        }
        add(sibling);
        return true;
    };
    while (take(found[0].previousElementSibling, (sibling) => found.unshift(sibling))) {
        // Upwards.
    }
    while (take(found[found.length - 1].nextElementSibling, (sibling) => found.push(sibling))) {
        // Downwards.
    }
    return found;
};

/**
 * The box around all the copied blocks, in viewport coordinates.
 *
 * @return {{left: Number, top: Number, width: Number, height: Number}}
 */
const blocksRect = () => {
    const rects = blocks.map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
    if (!rects.length) {
        return {left: 0, top: 0, width: 0, height: 0};
    }
    const left = Math.min(...rects.map((r) => r.left));
    const top = Math.min(...rects.map((r) => r.top));
    return {
        left,
        top,
        width: Math.max(...rects.map((r) => r.right)) - left,
        height: Math.max(...rects.map((r) => r.bottom)) - top,
    };
};

/**
 * Make a copy safe to sit in the document: nothing runs or loads again, and its form fields
 * cannot be submitted, take over a label, or uncheck the real radio buttons.
 *
 * @param {Element} source The element that was copied.
 * @param {Element} copy Its deep clone, not yet in the document.
 * @return {Element} The element to show.
 */
const neutralise = (source, copy) => {
    const withSelf = (root, selector) => [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)];
    withSelf(copy, 'input, select, textarea, button, form, label').forEach((el) => {
        ['name', 'id', 'form', 'for', 'action', 'autofocus'].forEach((attribute) => el.removeAttribute(attribute));
        if (el.type === 'password' || el.type === 'hidden') {
            el.value = '';
            el.removeAttribute('value');
        }
    });
    withSelf(copy, 'script, object, embed').forEach((el) => el.remove());

    // Players and frames are not copied: an empty box of the same size keeps the layout.
    const live = withSelf(source, 'iframe, video, audio');
    let shown = copy;
    withSelf(copy, 'iframe, video, audio').forEach((el, i) => {
        const rect = live[i].getBoundingClientRect();
        const box = document.createElement('div');
        box.style.cssText = `display:inline-block;width:${rect.width}px;height:${rect.height}px`;
        if (el === copy) {
            shown = box;
        } else {
            el.replaceWith(box);
        }
    });
    return shown;
};

/**
 * Copy the current blocks into the lens, and watch them for changes.
 *
 * @param {Element} page The #page element.
 * @return {void}
 */
const buildCopy = (page) => {
    const copies = blocks.map((source) => {
        const copy = neutralise(source, source.cloneNode(true));
        const style = getComputedStyle(source);
        copy.style.boxSizing = 'border-box';
        copy.style.width = source.getBoundingClientRect().width + 'px';
        if (style.display === 'inline') {
            copy.style.display = 'inline-block';
        }
        // A few rows on their own would size their columns differently from the whole table.
        const cells = (root) => [...(root.matches('td, th') ? [root] : []), ...root.querySelectorAll('td, th')];
        const widths = cells(source).map((cell) => cell.getBoundingClientRect().width);
        cells(copy).forEach((cell, i) => {
            cell.style.boxSizing = 'border-box';
            cell.style.width = widths[i] + 'px';
            cell.style.minWidth = widths[i] + 'px';
        });
        return copy;
    });
    // The mapping in render() measures from the border box, which outer margins are not part of.
    copies[0].style.marginTop = '0';
    copies[0].style.marginLeft = '0';

    let content = copies;
    for (let el = blocks[0] === page ? null : blocks[0].parentElement; el; el = el === page ? null : el.parentElement) {
        const shell = el.cloneNode(false);
        ['name', 'action'].forEach((attribute) => shell.removeAttribute(attribute));
        if (el === blocks[0].parentElement) {
            // The direct parent keeps its way of laying children out, without its own box.
            Object.entries({margin: '0', padding: '0', border: '0', position: 'static', transform: 'none',
                width: blocksRect().width + 'px', height: 'auto', 'min-height': '0', 'max-height': 'none'})
                .forEach(([name, value]) => shell.style.setProperty(name, value, 'important'));
        } else {
            shell.style.setProperty('display', 'contents', 'important');
        }
        shell.append(...content);
        content = [shell];
    }
    contentEl.replaceChildren(...content);

    observer.disconnect();
    blocks.forEach((el) => observer.observe(el, {childList: true, subtree: true, attributes: true, characterData: true}));
    dirty = false;
    copiedAt = performance.now();
};

/**
 * Per-frame loop: pick the block under the lens, copy it if it changed, and place both.
 *
 * @return {void}
 */
const render = () => {
    if (!active) {
        rafId = null;
        return;
    }
    rafId = requestAnimationFrame(render);

    // The lens stays on screen; what it magnifies is the point itself, right up to the edges.
    const lens = clampTarget(targetX, targetY);
    lensEl.style.transform = `translate(${lens.x - LENS_RADIUS}px, ${lens.y - LENS_RADIUS}px)`;
    const cx = Math.max(0, Math.min(window.innerWidth - 1, targetX));
    const cy = Math.max(0, Math.min(window.innerHeight - 1, targetY));

    const page = document.getElementById('page');
    if (!page) {
        return;
    }
    // Over the navbar, a drawer or our own panel there is no #page element: keep the last block.
    // The copy also has an id="page", so membership is tested against the real one.
    let hit = document.elementsFromPoint(cx, cy).find((el) => page.contains(el));
    if (!hit && !blocks.length) {
        hit = page.querySelector('#region-main') || page.firstElementChild;
    }
    if (blocks.some((el) => !el.isConnected)) {
        blocks = [];
        lastHit = null;
    }
    if (hit && hit !== lastHit) {
        lastHit = hit;
        const next = blocksFor(hit, page);
        if (next.length && (next.length !== blocks.length || next.some((el, i) => el !== blocks[i]))) {
            blocks = next;
            buildCopy(page);
        }
    } else if (blocks.length && dirty && performance.now() - copiedAt > REFRESH_MS) {
        buildCopy(page);
    }
    if (!blocks.length) {
        return;
    }

    // The colour filters are not inherited by the copy from where it sits now.
    const filter = getComputedStyle(page).filter;
    if (filter !== lastFilter) {
        contentEl.style.filter = filter;
        lastFilter = filter;
    }

    const rect = blocksRect();
    const lx = Math.max(0, Math.min(rect.width, cx - rect.left));
    const ly = Math.max(0, Math.min(rect.height, cy - rect.top));
    contentEl.style.width = rect.width + 'px';
    contentEl.style.transform = `translate(${LENS_RADIUS - zoom * lx}px, ${LENS_RADIUS - zoom * ly}px) scale(${zoom})`;
};

/**
 * Start the magnifier. Idempotent.
 *
 * @return {void}
 */
export const start = () => {
    if (active) {
        return;
    }
    active = true;
    zoom = ZOOM_DEFAULT;
    lastFilter = '';
    targetX = window.innerWidth / 2;
    targetY = window.innerHeight / 2;

    // Deliberately not `.local-a11y-root`: that class cancels the filter copied onto contentEl.
    // aria-hidden and inert make it invisible to assistive technology and to hit testing.
    lensEl = document.createElement('div');
    lensEl.className = 'local-a11y-magnifier';
    lensEl.setAttribute('aria-hidden', 'true');
    lensEl.inert = true;

    contentEl = document.createElement('div');
    contentEl.className = 'local-a11y-magnifier__content';
    lensEl.appendChild(contentEl);
    document.body.appendChild(lensEl);

    observer = new MutationObserver(() => {
        dirty = true;
    });
    // Typing changes no DOM node.
    onInput = () => {
        dirty = true;
    };
    document.addEventListener('input', onInput, true);

    onMouseMove = (e) => {
        targetX = e.clientX;
        targetY = e.clientY;
    };
    window.addEventListener('mousemove', onMouseMove);

    onKeyDown = (e) => {
        if (e.key === 'Escape') {
            // Something else already used this Escape (panel, tooltip, or an open Moodle dialogue).
            if (e.defaultPrevented || document.querySelector('.modal.show')) {
                return;
            }
            e.preventDefault();
            // Ask main.js to flip the panel switch off too.
            document.dispatchEvent(new CustomEvent('local_a11y/magnifier-disable'));
            return;
        }
        // Alt+Shift only: bare arrows and +/- belong to the page and to assistive technology.
        if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || isTypingContext()) {
            return;
        }
        // e.code, not e.key: with Alt held, macOS reports a different character.
        const actions = {
            ArrowUp: () => {
                targetY -= MOVE_STEP;
            },
            ArrowDown: () => {
                targetY += MOVE_STEP;
            },
            ArrowLeft: () => {
                targetX -= MOVE_STEP;
            },
            ArrowRight: () => {
                targetX += MOVE_STEP;
            },
            Equal: () => zoomBy(1),
            NumpadAdd: () => zoomBy(1),
            Minus: () => zoomBy(-1),
            NumpadSubtract: () => zoomBy(-1),
        };
        if (actions[e.code]) {
            e.preventDefault();
            actions[e.code]();
            targetX = Math.max(0, Math.min(window.innerWidth, targetX));
            targetY = Math.max(0, Math.min(window.innerHeight, targetY));
        }
    };
    document.addEventListener('keydown', onKeyDown);

    rafId = requestAnimationFrame(render);
};

/**
 * Stop the magnifier, leaving no listener, observer, frame or element behind. Idempotent.
 *
 * @return {void}
 */
export const stop = () => {
    if (!active) {
        return;
    }
    active = false;
    cancelAnimationFrame(rafId);
    rafId = null;
    observer.disconnect();
    observer = null;
    window.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('input', onInput, true);
    onMouseMove = null;
    onKeyDown = null;
    onInput = null;
    lensEl.remove();
    lensEl = null;
    contentEl = null;
    blocks = [];
    lastHit = null;
};

/**
 * Toggle the magnifier on/off.
 *
 * @param {Boolean} isActive Whether the magnifier should be shown.
 * @return {void}
 */
export const sync = (isActive) => (isActive ? start() : stop());

export default {start, stop, sync};
