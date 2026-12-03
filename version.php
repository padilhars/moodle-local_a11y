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
 * Plugin version information for local_a11y.
 *
 * @package    local_a11y
 * @author     Rodrigo Padilha Silveira <padilhars@gmail.com>
 * @author     Jerônimo Medina Madruga <jeronimo.madruga@gmail.com>
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @since      0.1.0
 */

defined('MOODLE_INTERNAL') || die();

$plugin->component = 'local_a11y';
$plugin->version   = 2026120301;
// D92: $plugin->requires lowered from 2025041500 to 2025041409 - the real
// build number the MOODLE_500_STABLE branch actually reaches (confirmed
// live by the CI run in D67). $plugin->supported below was widened back
// to include 500 only after a real CI run (GitHub Actions run 38561624902,
// 14/10/2026) confirmed - install + phplint/phpcpd/phpmd/codechecker/
// validate/savepoints/mustache/grunt/phpunit/behat, all 4 combinations
// (PHP 8.3/8.4 x Postgres/MariaDB) - that the plugin actually installs and
// passes against MOODLE_500_STABLE with this requires value. Not an
// assumption or analogy this time: this project's own discipline
// (DECISIONS.md D66-D71, reaffirmed in D92) is to never change a
// compatibility value without exactly this kind of real evidence.
// D98: $plugin->supported widened to [500, 503] - GitHub Actions run
// 39185579430 (18-19/10/2026) confirmed, all 4 combinations (PHP 8.3/8.4 x
// Postgres/MariaDB) against MOODLE_503_STABLE, that the plugin installs and
// passes every check (phplint/phpcpd/phpmd/codechecker/validate/savepoints/
// mustache/grunt/phpunit 64 tests 204 assertions/behat 18/18 scenarios).
// $plugin->requires left unchanged: 2025041409 is still <= the real build
// number MOODLE_503_STABLE reaches (2026100500.02), so the existing lower
// bound already covers it - no evidence-based reason to raise it.
// D99 fix: $plugin->supported is a 2-element [min, max] RANGE, not a list of
// each tested branch - core\plugininfo\base::load_disk_version() throws a
// coding_exception ("Incorrect syntax in plugin supported declaration") for
// anything other than exactly 2 ints (confirmed live, running
// admin/cli/upgrade.php in production with the earlier [500, 502, 503]).
// [500, 503] already covers every branch in between, including 501 (never
// explicitly CI-tested, same as it already implicitly was in the prior
// [500, 502] range).
// D108: $plugin->requires lowered from 2025041409 (the MOODLE_500_STABLE head
// CI happened to test in D92) to 2025041402.07 = Moodle 5.0.2+ (Build:
// 20250906), commit a2f7f13d7c7, at the user's request to support that
// exact build. Evidence, not analogy: the plugin was installed into a real
// 5.0.2+ (20250906) checkout - refused with the old value ("Dependencies
// check failed for local_a11y"), installed with this one - and the full
// PHPUnit suite passed there (see DECISIONS.md D108). Nothing in the plugin
// uses a core API introduced after that build.
// D109: no change to this value. The README/CI used to claim "PHP 8.3+" for
// the plugin as a whole, which was never checked against this exact build's
// own requirement - its admin/environment.xml/composer.json need only PHP
// 8.2.0+, confirmed by a real PHPUnit run (64/64 green) under PHP 8.2.36.
// The 8.3 figure was real too, just for a later point on the same
// MOODLE_500_STABLE branch (D66) - this plugin never imposes a PHP floor of
// its own, so $plugin->requires (a Moodle-version constraint, not a PHP one)
// did not need to move.
$plugin->requires  = 2025041402.07;
$plugin->supported = [500, 503];
$plugin->maturity  = MATURITY_STABLE;
$plugin->release   = '1.2.8';
