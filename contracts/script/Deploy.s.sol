// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {SimpleCheckIn} from "../src/SimpleCheckIn.sol";

contract Deploy is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);
        SimpleCheckIn deployed = new SimpleCheckIn();
        vm.stopBroadcast();
        console2.log("SimpleCheckIn:", address(deployed));
    }
}
