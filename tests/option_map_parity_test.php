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
 * The option maps are duplicated in PHP and JavaScript: fail when they drift apart.
 *
 * @package    local_a11y
 * @copyright  Universidade Federal de Pelotas - UFPel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(manager::class)]
final class option_map_parity_test extends \basic_testcase {
    /**
     * Keys of a `const NAME = {...};` object literal in an AMD source file.
     *
     * @param string $file File name under amd/src.
     * @param string $name Constant name.
     * @return string[] Sorted keys, without signLanguage (conditional in PHP, always present in JS).
     */
    private function js_keys(string $file, string $name): array {
        $source = file_get_contents(__DIR__ . '/../amd/src/' . $file);
        $this->assertSame(1, preg_match('/const ' . $name . ' = \{(.*?)\n\};/s', $source, $match));
        preg_match_all('/^\s+([A-Za-z]+):/m', $match[1], $keys);
        $keys = array_values(array_diff($keys[1], ['signLanguage']));
        sort($keys);
        return $keys;
    }

    public function test_javascript_maps_match_php(): void {
        $sorted = function (array $map): array {
            $keys = array_values(array_diff(array_keys($map), ['signLanguage']));
            sort($keys);
            return $keys;
        };

        $this->assertSame($sorted(manager::get_default_settings()), $this->js_keys('storage.js', 'DEFAULT_SETTINGS'));
        $this->assertSame($sorted(manager::get_stepper_max()), $this->js_keys('storage.js', 'STEPPER_MAX'));
        $this->assertSame($sorted(manager::get_boolean_class_map()), $this->js_keys('effects.js', 'BOOL_CLASS_MAP'));
        $this->assertSame(
            $sorted(manager::get_stepper_class_prefix_map()),
            $this->js_keys('effects.js', 'STEPPER_CLASS_PREFIX_MAP')
        );
    }
}
