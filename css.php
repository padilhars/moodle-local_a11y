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

/**
 * Serves the plugin stylesheet (a11y.css), only to pages where the plugin is active.
 *
 * It is deliberately not called styles.css: Moodle adds that file to the theme CSS of every
 * page, even with the plugin switched off. Static, public content: no session, no database.
 *
 * @package    local_a11y
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

// phpcs:disable moodle.Files.RequireLogin.Missing
define('NO_DEBUG_DISPLAY', true);
define('ABORT_AFTER_CONFIG', true);

require('../../config.php');
require_once($CFG->dirroot . '/lib/configonlylib.php');
require_once($CFG->dirroot . '/lib/csslib.php');

$css = file_get_contents(__DIR__ . '/a11y.css');
// Comments are most of the file.
$css = preg_replace(['~/\*.*?\*/~s', '~\n\s*\n+~'], ['', "\n"], $css);

css_send_cached_css_content($css, sha1($css));
