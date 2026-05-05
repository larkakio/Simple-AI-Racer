// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console2} from "forge-std/Test.sol";
import {SimpleCheckIn} from "../src/SimpleCheckIn.sol";

contract SimpleCheckInTest is Test {
    SimpleCheckIn public c;

    address alice = address(0xA11CE);

    function setUp() public {
        c = new SimpleCheckIn();
    }

    function test_first_check_in() public {
        vm.warp(1700000000); // non-zero UTC day bucket
        vm.startPrank(alice);
        uint256 day = block.timestamp / 1 days;
        vm.expectEmit(true, true, false, true);
        emit SimpleCheckIn.CheckedIn(alice, day, 1);
        c.checkIn();
        vm.stopPrank();

        assertEq(c.streak(alice), 1);
        assertEq(c.lastDayIndex(alice), block.timestamp / 1 days);
    }

    function test_revert_if_value_sent() public {
        vm.deal(alice, 1 ether);
        vm.startPrank(alice);
        vm.expectRevert(SimpleCheckIn.ValueNotZero.selector);
        c.checkIn{value: 1 wei}();
        vm.stopPrank();
    }

    function test_revert_second_check_same_day() public {
        vm.warp(1700000000);
        vm.startPrank(alice);
        c.checkIn();
        vm.expectRevert(SimpleCheckIn.AlreadyCheckedInToday.selector);
        c.checkIn();
        vm.stopPrank();
    }

    function test_next_day_increments_streak() public {
        vm.warp(1700000000);
        uint256 day0 = block.timestamp / 1 days;
        vm.startPrank(alice);
        c.checkIn();

        vm.warp((day0 + 1) * 1 days + 1);
        c.checkIn();
        vm.stopPrank();

        assertEq(c.streak(alice), 2);
        assertEq(c.lastDayIndex(alice), day0 + 1);
    }

    function test_skip_day_resets_streak() public {
        vm.warp(1700000000);
        uint256 day0 = block.timestamp / 1 days;
        vm.startPrank(alice);
        c.checkIn();

        vm.warp((day0 + 2) * 1 days + 1);
        c.checkIn();
        vm.stopPrank();

        assertEq(c.streak(alice), 1);
    }
}
