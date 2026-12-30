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
 * Persistence: Moodle user preference for logged-in (non-guest) users,
 * localStorage for everyone else, with one-time migration of a guest's
 * localStorage settings into their user preference on first login.
 *
 * `user_preference_allow_ajax_update()` / `lib/ajax/setuserpref.php` were
 * removed in this Moodle version (see MDL-79124) in favour of the
 * `core_user/repository` route-based module used here - see DECISIONS.md.
 *
 * @module     local_a11y/storage
 * @description Persistence: Moodle user preference for logged-in users, localStorage otherwise.
 * @author     Rodrigo Padilha Silveira <padilhars@gmail.com>
 * @author     Jerônimo Medina Madruga <jeronimo.madruga@gmail.com>
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @version    0.1.0
 * @since      0.1.0
 */

import {setUserPreference} from 'core_user/repository';

// Module-private (dead-code audit: was exported/in the default export
// object, but never consumed as Storage.PREFERENCE_NAME anywhere outside
// this file).
const PREFERENCE_NAME = 'local_a11y_settings';

// Guest choices are only carried into an account when made in this same tab, moments before
// the login: on a shared computer, anything else may belong to somebody else.
const GUEST_KEY = 'local_a11y_guest_at';
const GUEST_CARRY_MS = 10 * 60 * 1000;

export const DEFAULT_SETTINGS = {
    readableFont: false,
    // fontVariant (AUDIT-V2 LGPD-002, renamed from dyslexicFont): see
    // classes/options.php's comment on this option's id for why.
    fontVariant: 0,
    highlightTitles: false,
    highlightLinks: false,
    highlightButtons: false,
    hideImages: false,
    tooltips: false,
    // signLanguage (D54): always present here, unconditionally, unlike
    // its entry in classes/manager.php::get_default_settings() (which IS
    // conditional on the local_vlibras integration being on) - this file
    // can't ask core_plugin_manager anything, it just needs a safe shape.
    // A stale true value here (e.g. guest localStorage from when the
    // integration used to be on) only ever adds the 'a11y-sign-language'
    // body class on its own, which matches no CSS rule by itself - see
    // classes/manager.php's own comment on get_boolean_class_map() for the
    // full reasoning.
    signLanguage: false,
    pauseAnimations: false,
    silenceMedia: false,
    textSize: 0,
    lineHeight: 0,
    textSpacing: 0,
    wordSpacing: 0,
    textAlign: 0,
    bionicReading: false,
    contrast: 0,
    invertColors: false,
    colorChange: 0,
    saturation: 0,
    blueLightFilter: 0,
    readingGuide: false,
    readingMask: false,
    magnifier: false,
    cursor: 0,
    focusMode: 0,
    contentWidth: 0,
    screenReader: false,
    virtualKeyboard: false,
    voiceCommands: false,
    faceNavigation: false,
};

const STEPPER_MAX = {
    fontVariant: 2,
    textSize: 4,
    lineHeight: 3,
    textSpacing: 3,
    wordSpacing: 3,
    textAlign: 4,
    contrast: 3,
    colorChange: 3,
    saturation: 3,
    blueLightFilter: 3,
    cursor: 2,
    focusMode: 3,
    contentWidth: 3,
};

/**
 * Merge a raw (possibly partial/untrusted) object onto the defaults,
 * clamping stepper values and coercing booleans - the client-side mirror of
 * classes/manager.php::sanitize_settings(). Unknown keys are dropped.
 *
 * Module-private (dead-code audit: was exported/in the default export
 * object, but never consumed as Storage.sanitize anywhere outside this
 * file - only getSettings() below, in the same module, ever calls it).
 *
 * @param {Object|null} raw The raw, possibly partial/untrusted settings object (or null).
 * @return {Object} A full settings object with every key from DEFAULT_SETTINGS present and sanitized.
 */
const sanitize = (raw) => {
    const result = {...DEFAULT_SETTINGS};
    if (!raw || typeof raw !== 'object') {
        return result;
    }
    Object.keys(DEFAULT_SETTINGS).forEach((key) => {
        if (!(key in raw)) {
            return;
        }
        if (key in STEPPER_MAX) {
            // A guest's localStorage (the only place this sanitize() ever
            // runs against untrusted data - see getSettings() below) can
            // hold a legacy boolean for a key that used to be a toggle and
            // became a stepper (focusMode, D52). parseInt(true, 10)
            // stringifies to "true" and returns NaN -> the `|| 0` fallback
            // below would silently turn a legacy "on" into level 0 (off)
            // instead of preserving it. Coerce true/false to 1/0 first, so
            // any future toggle-to-stepper migration gets this for free too.
            let rawValue = raw[key];
            if (typeof rawValue === 'boolean') {
                rawValue = rawValue ? 1 : 0;
            }
            const value = parseInt(rawValue, 10) || 0;
            result[key] = Math.max(0, Math.min(STEPPER_MAX[key], value));
        } else {
            result[key] = Boolean(raw[key]);
        }
    });
    return result;
};

/**
 * Read and JSON-parse the settings stored in localStorage, if any.
 *
 * @return {Object|null} The parsed object, or null if unset/unavailable/invalid JSON.
 */
const readLocalStorage = () => {
    try {
        const raw = window.localStorage.getItem(PREFERENCE_NAME);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
};

/**
 * JSON-stringify and write a settings object to localStorage. Silently
 * ignores failures (storage full, private browsing, etc.) - best-effort
 * persistence, matching the prototype.
 *
 * @param {Object} settings The settings object to persist.
 * @return {void}
 */
const writeLocalStorage = (settings) => {
    try {
        window.localStorage.setItem(PREFERENCE_NAME, JSON.stringify(settings));
        window.sessionStorage.setItem(GUEST_KEY, Date.now());
    } catch (e) {
        // Storage full/unavailable (private browsing) - silently ignore, matching
        // the prototype's "best effort" persistence.
    }
};

/**
 * Remove the guest settings from this browser, returning them only if they can be attributed
 * to the person who has just logged in.
 *
 * @return {Object|null}
 */
const takeGuestSettings = () => {
    const local = readLocalStorage();
    try {
        const at = Number(window.sessionStorage.getItem(GUEST_KEY));
        window.sessionStorage.removeItem(GUEST_KEY);
        window.localStorage.removeItem(PREFERENCE_NAME);
        return Date.now() - at < GUEST_CARRY_MS ? local : null;
    } catch (e) {
        return null;
    }
};

/**
 * Load the current settings.
 *
 * @param {Boolean} isLoggedIn True for a real (non-guest) logged-in user.
 * @return {Promise<Object>} Resolves to a full, sanitized settings object.
 */
export const getSettings = async(isLoggedIn) => {
    if (!isLoggedIn) {
        return sanitize(readLocalStorage());
    }

    // Always cleared, so it cannot come back after logout.
    const local = takeGuestSettings();

    // The saved preference is already in the page (renderer::render_nofouc_script()), so no
    // request is needed; null means nothing was saved yet.
    if (window.localA11yServerSettings) {
        return sanitize(window.localA11yServerSettings);
    }

    if (local) {
        const migrated = sanitize(local);
        await saveSettings(migrated, true);
        return migrated;
    }

    return sanitize(null);
};

/**
 * Persist the current settings.
 *
 * @param {Object} settings The settings object to persist.
 * @param {Boolean} isLoggedIn True for a real (non-guest) logged-in user.
 * @return {Promise} Resolves once the preference/localStorage write completes.
 */
let unsaved = null;
let writing = null;

/**
 * Write the latest unsaved value until there is none left.
 *
 * @return {Promise<void>}
 */
const writePending = async() => {
    try {
        while (unsaved !== null) {
            const value = unsaved;
            unsaved = null;
            await setUserPreference(PREFERENCE_NAME, value);
        }
    } finally {
        writing = null;
    }
};

export const saveSettings = async(settings, isLoggedIn) => {
    if (!isLoggedIn) {
        writeLocalStorage(settings);
        return;
    }
    // D95 follow-up: mirrors the try/catch already in getSettings() above -
    // a server-side failure (confirmed live: core_user/repository's REST
    // call 500ing on this environment) must not throw an unhandled
    // rejection out of commit()'s caller and break the rest of that
    // function. The setting still took effect for this page load (the
    // body-class/JS-module application already happened independently,
    // before this call) - only the *persisted* copy is at risk, same
    // "never let a storage/JSON error break the page" principle the rest
    // of this module already follows.
    try {
        // One write at a time, and clicks made while one is in flight collapse into the
        // next one: no parallel requests landing out of order, no delay before the first.
        unsaved = JSON.stringify(settings);
        writing = writing || writePending();
        await writing;
    } catch (e) {
        // Ignore - see comment above.
    }
};

export default {
    DEFAULT_SETTINGS,
    getSettings,
    saveSettings,
};
