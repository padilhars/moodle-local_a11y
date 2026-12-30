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
 * Reading mask: dims everything above/below a stripe that follows the mouse
 * vertically, ported from ReadingMask in _design-reference/a11y-panel.jsx.
 *
 * @module     local_a11y/reading_mask-lazy
 * @description Reading mask: dims everything above/below a stripe that follows the mouse.
 * @author     Rodrigo Padilha Silveira <padilhars@gmail.com>
 * @author     Jerônimo Medina Madruga <jeronimo.madruga@gmail.com>
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @version    0.1.0
 * @since      0.1.0
 */

const STRIPE_HEIGHT = 110;

let top = null;
let bottom = null;
let onMove = null;
let onFocus = null;

/**
 * Start following the pointer (mouse, pen or finger) and keyboard focus. Idempotent.
 *
 * @return {void}
 */
export const start = () => {
    if (top) {
        return;
    }
    top = document.createElement('div');
    top.className = 'local-a11y-root local-a11y-reading-mask-top';
    bottom = document.createElement('div');
    bottom.className = 'local-a11y-root local-a11y-reading-mask-bottom';
    document.body.appendChild(top);
    document.body.appendChild(bottom);

    const follow = (y) => {
        top.style.height = Math.max(0, y - (STRIPE_HEIGHT / 2)) + 'px';
        bottom.style.height = Math.max(0, window.innerHeight - y - (STRIPE_HEIGHT / 2)) + 'px';
    };
    // TouchEvents too: the browser cancels pointer events as soon as a finger starts scrolling.
    onMove = (e) => follow(e.touches ? e.touches[0].clientY : e.clientY);
    // Keyboard and switch users have no pointer: go to what they focus.
    onFocus = (e) => {
        if (e.target.closest && !e.target.closest('.local-a11y-root')) {
            const rect = e.target.getBoundingClientRect();
            follow(rect.top + Math.min(rect.height, STRIPE_HEIGHT) / 2);
        }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onMove);
    window.addEventListener('touchmove', onMove, {passive: true});
    document.addEventListener('focusin', onFocus);
};

/**
 * Stop and remove the overlays. Idempotent.
 *
 * @return {void}
 */
export const stop = () => {
    if (!top) {
        return;
    }
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onMove);
    window.removeEventListener('touchmove', onMove);
    document.removeEventListener('focusin', onFocus);
    onFocus = null;
    top.remove();
    bottom.remove();
    top = null;
    bottom = null;
    onMove = null;
};

/**
 * Toggle the reading mask on/off.
 *
 * @param {Boolean} active Whether the reading mask should be shown.
 * @return {void}
 */
export const sync = (active) => (active ? start() : stop());

export default {start, stop, sync};
