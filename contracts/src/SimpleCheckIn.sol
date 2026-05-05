// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Daily check-in on Base. One successful `checkIn` per UTC calendar day (Unix day index).
/// @dev Uses `block.timestamp / 1 days` as the day bucket (UTC-aligned with Unix epoch).
contract SimpleCheckIn {
    error ValueNotZero();
    error AlreadyCheckedInToday();

    event CheckedIn(address indexed user, uint256 indexed dayIndex, uint256 streak);

    mapping(address => uint256) public lastDayIndex;
    mapping(address => uint256) public streak;

    function checkIn() external payable {
        if (msg.value != 0) revert ValueNotZero();

        uint256 day = block.timestamp / 1 days;
        uint256 last = lastDayIndex[msg.sender];

        // `last == 0` means never checked in; otherwise same bucket is a repeat.
        if (last != 0 && last == day) revert AlreadyCheckedInToday();

        uint256 newStreak;
        if (last == 0) {
            newStreak = 1;
        } else if (day == last + 1) {
            newStreak = streak[msg.sender] + 1;
        } else {
            newStreak = 1;
        }

        lastDayIndex[msg.sender] = day;
        streak[msg.sender] = newStreak;

        emit CheckedIn(msg.sender, day, newStreak);
    }
}
