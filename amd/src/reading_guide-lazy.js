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
 * Reading guide: a thin horizontal line that follows the mouse vertically,
 * ported from ReadingGuide in _design-reference/a11y-panel.jsx.
 *
 * @module     local_a11y/reading_guide-lazy
 * @description Reading guide: a thin horizontal line that follows the mouse vertically.
 * @author     Rodrigo Padilha Silveira <padilhars@gmail.com>
 * @author     Jerônimo Medina Madruga <jeronimo.madruga@gmail.com>
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @version    0.1.0
 * @since      0.1.0
 */

let el = null;
let onMove = null;
let onFocus = null;

/**
 * Start following the pointer (mouse, pen or finger) and keyboard focus. Idempotent.
 *
 * @return {void}
 */
export const start = () => {
    if (el) {
        return;
    }
    el = document.createElement('div');
    el.className = 'local-a11y-root local-a11y-reading-guide';
    document.body.appendChild(el);

    const follow = (y) => {
        el.style.transform = `translateY(${y - 1.5}px)`;
    };
    // TouchEvents too: the browser cancels pointer events as soon as a finger starts scrolling.
    onMove = (e) => follow(e.touches ? e.touches[0].clientY : e.clientY);
    // Keyboard and switch users have no pointer: go to what they focus.
    onFocus = (e) => {
        if (e.target.closest && !e.target.closest('.local-a11y-root')) {
            const rect = e.target.getBoundingClientRect();
            follow(rect.bottom);
        }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onMove);
    window.addEventListener('touchmove', onMove, {passive: true});
    document.addEventListener('focusin', onFocus);
};

/**
 * Stop and remove the overlay. Idempotent.
 *
 * @return {void}
 */
export const stop = () => {
    if (!el) {
        return;
    }
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onMove);
    window.removeEventListener('touchmove', onMove);
    document.removeEventListener('focusin', onFocus);
    el.remove();
    el = null;
    onMove = null;
    onFocus = null;
};

/**
 * Toggle the reading guide on/off.
 *
 * @param {Boolean} active Whether the reading guide should be shown.
 * @return {void}
 */
export const sync = (active) => (active ? start() : stop());

export default {start, stop, sync};
