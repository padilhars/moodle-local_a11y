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

namespace local_a11y;

/**
 * Checks that the voice command help matches the commands the module understands.
 *
 * @package    local_a11y
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @coversNothing
 */
#[\PHPUnit\Framework\Attributes\CoversNothing]
final class voice_help_test extends \basic_testcase {
    /**
     * Every action is documented in every language of the help.
     */
    public function test_every_voice_action_is_in_the_help(): void {
        global $CFG;
        $root = $CFG->dirroot . '/local/a11y';
        $js = file_get_contents($root . '/amd/src/voice_commands-lazy.js');
        preg_match_all('/\{patterns: \[([^\]]+)\], action: \'(\w+)\'\}/', $js, $commands, PREG_SET_ORDER);
        $this->assertGreaterThan(50, count($commands));

        foreach (['en', 'pt_br'] as $lang) {
            $string = [];
            require($root . '/lang/' . $lang . '/local_a11y.php');
            $help = implode(' ', array_filter($string, fn($key) => str_starts_with($key, 'help_vc_'), ARRAY_FILTER_USE_KEY));
            foreach ($commands as [, $patterns, $action]) {
                preg_match_all("/'([^']+)'/", $patterns, $spoken);
                $found = array_filter($spoken[1], fn($phrase) => str_contains($help, '"' . $phrase . '"'));
                $this->assertNotEmpty($found, "{$action} is missing from the {$lang} help");
            }
        }
    }
}
