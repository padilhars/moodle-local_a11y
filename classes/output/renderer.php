<?php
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

namespace local_a11y\output;

use local_a11y\config;
use local_a11y\manager;

/**
 * Renderer for local_a11y.
 *
 * @package    local_a11y
 * @author     Rodrigo Padilha Silveira <padilhars@gmail.com>
 * @author     Jerônimo Medina Madruga <jeronimo.madruga@gmail.com>
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @since      0.1.0
 */
class renderer extends \plugin_renderer_base {
    /**
     * HTML injected into <head>: just the colour-blindness SVG filter defs.
     * The no-FOUC bootstrap itself has to run from the *top of body* (see
     * render_nofouc_script()) because `document.body` does not exist yet
     * while <head> is being parsed.
     *
     * @return string Safe HTML, ready for raw (unescaped) output into <head>.
     */
    public function render_head_html(): string {
        return $this->render_effect_color_vars();
    }

    /**
     * Synchronous inline bootstrap script: reads the settings already known
     * server-side (logged-in users, embedded as JSON) or falls back to
     * reading localStorage (guests), computes the same `a11y-*` body classes
     * amd/src/effects.js would, and applies them immediately - before any
     * page content below this point paints - eliminating FOUC.
     *
     * This duplicates a small slice of the class-name logic in
     * amd/src/effects.js by necessity: this has to run synchronously before
     * the AMD loader is even available, so it cannot import that module.
     * Keep the two in sync when either one changes.
     *
     * @return string A <script>...</script> tag, ready for raw (unescaped) output.
     */
    public function render_nofouc_script(): string {
        $isloggedin = isloggedin() && !isguestuser();
        // Null means "no preference saved yet": amd/src/storage.js may then carry the guest values over.
        $stored = $isloggedin ? get_user_preferences(manager::PREFERENCE_NAME) : null;

        // Only trust the server-rendered value when we actually know it
        // (logged-in user); otherwise emit null so the script reads
        // localStorage itself, matching amd/src/storage.js's own fallback.
        //
        // Security audit finding (defence in depth, not exploitable today):
        // every value below is guaranteed bool/int (manager::sanitize_settings())
        // or a hardcoded PHP string/array, never user-supplied free text, so
        // none of them can contain `</script>` as things stand. That safety
        // depends entirely on that invariant holding forever, though - the
        // JSON_HEX_* flags make it true unconditionally instead, at zero cost,
        // so a future settings key that happens to hold a string can never
        // break out of this inline <script> even if sanitize_settings() isn't
        // updated to match.
        $jsonflags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
        // Disabled options are kept here (the class maps below ignore them), so saving does not drop them.
        $serversettings = $stored === null ? 'null'
            : json_encode(manager::sanitize_settings(json_decode($stored, true), false), $jsonflags);
        $loggedinjs = $isloggedin ? 'true' : 'false';
        $preferencename = json_encode(manager::PREFERENCE_NAME, $jsonflags);
        // Only options the admin left enabled: localStorage and old preferences may still hold others.
        $enabled = array_flip(config::enabled_features());
        $boolmap = json_encode(array_intersect_key(manager::get_boolean_class_map(), $enabled), $jsonflags);
        $steppermap = json_encode(array_intersect_key(manager::get_stepper_class_prefix_map(), $enabled), $jsonflags);

        $js = <<<JS
(function() {
    try {
        var settings = {$serversettings};
        window.localA11yServerSettings = settings;
        if ({$loggedinjs}) {
            // Only the copy made by this tab (amd/src/storage.js) in the last 10 minutes is carried over.
            // It lives in sessionStorage because Moodle's login page empties localStorage (5.0 to 5.2),
            // and is taken here because 5.3 empties both when the login changes. Both are removed, so
            // nothing reaches somebody else or comes back after logout.
            var guest = JSON.parse(window.sessionStorage.getItem('local_a11y_guest') || 'null');
            window.sessionStorage.removeItem('local_a11y_guest');
            window.localStorage.removeItem({$preferencename});
            window.localA11yGuestSettings = guest && Date.now() - guest.at < 600000 ? guest.settings : null;
        }
        // Never for a logged-in user: what is in this browser may be somebody else's.
        if (!settings && !{$loggedinjs}) {
            var raw = window.localStorage ? window.localStorage.getItem({$preferencename}) : null;
            settings = raw ? JSON.parse(raw) : null;
        }
        if (!settings) {
            return;
        }
        var boolMap = {$boolmap};
        var stepperMap = {$steppermap};
        var classes = [];
        if (window.self !== window.top) {
            // In an iframe the parent page's colour filter already covers us; a second one would undo it.
            delete boolMap.invertColors;
            delete stepperMap.saturation;
            delete stepperMap.colorChange;
            delete stepperMap.blueLightFilter;
        }
        Object.keys(boolMap).forEach(function(key) {
            if (settings[key]) {
                classes.push(boolMap[key]);
            }
        });
        Object.keys(stepperMap).forEach(function(key) {
            // A guest's localStorage can still hold a pre-D52 legacy
            // boolean for a key that has since become a stepper (focusMode:
            // true/false) - this path never goes through sanitize_settings()
            // server-side (guests have no server record), so it has to
            // guard for itself. parseInt(true, 10) stringifies to "true"
            // first and returns NaN -> the `|| 0` fallback would silently
            // turn a legacy "on" into level 0 (off) instead of preserving
            // it - coerce true/false to 1/0 before parseInt ever runs.
            var raw = settings[key];
            if (typeof raw === 'boolean') {
                raw = raw ? 1 : 0;
            }
            var value = parseInt(raw, 10) || 0;
            if (value > 0) {
                classes.push(stepperMap[key] + value);
            }
        });
        if (classes.length) {
            document.body.className += ' ' + classes.join(' ');
        }
    } catch (e) {
        // Never let a storage/JSON error break the page.
    }
})();
JS;

        // The SVG filters live here, in <body>: an <svg> inside <head> ends the head early.
        // Linked here, not from <head>: it has to come after the theme CSS to override it. The
        // browser still holds rendering until it arrives. The revision busts the long cache.
        $stylesheet = new \moodle_url('/local/a11y/css.php', ['v' => filemtime(__DIR__ . '/../../a11y.css')]);
        return \html_writer::empty_tag('link', ['rel' => 'stylesheet', 'href' => $stylesheet->out(false)])
            . $this->render_colourblind_filters() . '<script>' . $js . '</script>';
    }

    /**
     * HTML injected before </body>: the FAB + panel markup. The AMD
     * bootstrap call itself is done by hook_callbacks via
     * $PAGE->requires->js_call_amd(), not here, so it participates in
     * Moodle's normal JS loading/caching instead of an inline <script>.
     *
     * @return string Concatenated safe HTML for the FAB and panel, ready for raw output.
     */
    public function render_footer_html(): string {
        $fab = new fab();
        $panel = new panel();

        // The panel is large and rarely opened: inside <template> it costs no DOM, style or
        // layout work until amd/src/panel.js moves it into the page on first open.
        return $this->render($fab)
            . '<template id="local-a11y-panel-template">' . $this->render($panel) . '</template>';
    }

    /**
     * HTML injected into <head>: a tiny inline <style> defining the 4
     * admin-configurable page-effect colours (config::get_effect_colors())
     * as CSS custom properties on :root - --a11y-highlight-titles-color,
     * --a11y-highlight-links-color, --a11y-highlight-buttons-color
     * (Highlight Titles/Links/Buttons, independently configurable) and
     * --a11y-guide-color (Reading Guide) - consumed by the matching
     * rules in styles.css. Custom-property inheritance resolves from
     * wherever they're declared down through the whole DOM regardless of
     * stylesheet load order, so an early <head> declaration reaches rules
     * in the (separately loaded, compiled-in) plugin stylesheet just fine.
     *
     * admin_setting_configcolourpicker already validates hex on save, but
     * re-validated here too before it goes into raw HTML - defence in
     * depth against a malformed value somehow ending up in config either
     * way (matches this plugin's general stance on trusting stored config,
     * e.g. footer_text()'s own format_text() pass).
     *
     * @return string A <style>...</style> tag, ready for raw (unescaped) output.
     */
    private function render_effect_color_vars(): string {
        $colors = config::get_effect_colors();
        $hex = '/^#[0-9a-fA-F]{3,8}$/';
        $valid = function (string $color, string $default) use ($hex): string {
            return preg_match($hex, $color) ? $color : $default;
        };
        $titles = $valid($colors['highlighttitles'], '#eab308');
        $links = $valid($colors['highlightlinks'], '#1d4ed8');
        $buttons = $valid($colors['highlightbuttons'], '#c2410c');
        $readingguide = $valid($colors['readingguide'], '#1d4ed8');
        return '<style>:root{'
            . '--a11y-highlight-titles-color:' . $titles . ';'
            . '--a11y-highlight-links-color:' . $links . ';'
            . '--a11y-highlight-buttons-color:' . $buttons . ';'
            . '--a11y-guide-color:' . $readingguide . ';'
            . '}</style>';
    }

    /**
     * SVG <filter> definitions used by the colour-adjustment (colour-blindness
     * simulation) stepper, referenced from styles.css via url(#local-a11y-*).
     * Kept as real SVG filters (not just CSS sepia/hue-rotate approximations)
     * for a more accurate simulation; see DECISIONS.md D6.
     *
     * @return string An inline (visually hidden) <svg> containing the 3 <filter> defs.
     */
    private function render_colourblind_filters(): string {
        // Colour CORRECTION (daltonisation): I + E(I - S), where S is the Machado, Oliveira &
        // Fluck (2009) simulation of that deficiency and E shifts the lost difference onto the
        // channels that are still perceived. Every row sums to 1, so white and greys are unchanged.
        $matrices = [
            'protanopia' => '1,0,0,0,0  0.479,0.477,0.044,0,0  0.597,-0.689,1.092,0,0  0,0,0,1,0',
            'deuteranopia' => '1,0,0,0,0  0.163,0.724,0.113,0,0  0.455,-0.646,1.191,0,0  0,0,0,1,0',
            'tritanopia' => '0.741,-0.407,0.666,0,0  0.075,0.585,0.339,0,0  0,0,1,0,0  0,0,0,1,0',
        ];
        $svg = '<svg aria-hidden="true" focusable="false" '
            . 'style="position:absolute;width:0;height:0;overflow:hidden;" '
            . 'xmlns="http://www.w3.org/2000/svg">';
        foreach ($matrices as $name => $matrix) {
            $svg .= '<filter id="local-a11y-' . $name . '" color-interpolation-filters="sRGB">'
                . '<feColorMatrix type="matrix" values="' . $matrix . '"/></filter>';
        }
        $svg .= '</svg>';
        return $svg;
    }
}
