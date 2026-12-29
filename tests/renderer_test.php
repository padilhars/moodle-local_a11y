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
 * Tests for the inline no-FOUC script.
 *
 * @package    local_a11y
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(output\renderer::class)]
final class renderer_test extends \advanced_testcase {
    public function test_nofouc_script_only_applies_enabled_features(): void {
        global $PAGE;
        $this->resetAfterTest();
        set_config('enabledfeatures', 'readableFont,textSize', 'local_a11y');

        $script = $PAGE->get_renderer('local_a11y')->render_nofouc_script();

        $this->assertStringContainsString('a11y-readable-font', $script);
        $this->assertStringContainsString('a11y-text-size-', $script);
        $this->assertStringNotContainsString('a11y-invert', $script);
        $this->assertStringNotContainsString('a11y-contrast-', $script);
    }

    public function test_preference_write_is_accepted_untouched_or_refused(): void {
        $good = '{"invertColors":true,"textSize":2,"signLanguage":false}';
        $this->assertSame($good, manager::clean_preference($good));
        $this->assertNull(manager::clean_preference('{"junk":1}'));
        $this->assertNull(manager::clean_preference('{"textSize":"2"}'));
        $this->assertNull(manager::clean_preference('not json'));
        $this->assertNull(manager::clean_preference('{"textSize":1}' . str_repeat(' ', 5000)));
    }
}
