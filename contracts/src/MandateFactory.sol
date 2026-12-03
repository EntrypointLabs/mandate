// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IPriceOracle, ISwapVenue} from "./Interfaces.sol";
import {MandateVault} from "./MandateVault.sol";

/// @notice Deploys one vault per published index. USDC, the oracle and the swap venue are fixed per factory,
///         so a creator can only choose the basket and its rules, never where the assets can go.
contract MandateFactory {
    IERC20 public immutable usdc;
    IPriceOracle public immutable oracle;
    ISwapVenue public immutable venue;

    /// @notice keccak256(indexId) => vault. An index id can be published once.
    mapping(bytes32 => address) public vaultOf;
    address[] public allVaults;

    event VaultCreated(string indexId, address indexed vault, address indexed creator);

    error AlreadyPublished(string indexId);

    constructor(IERC20 usdc_, IPriceOracle oracle_, ISwapVenue venue_) {
        usdc = usdc_;
        oracle = oracle_;
        venue = venue_;
    }

    function create(
        string calldata indexId,
        string calldata name,
        string calldata symbol,
        address[] calldata tokens,
        uint16[] calldata targetBps,
        MandateVault.Rules calldata rules
    ) external returns (MandateVault vault) {
        bytes32 key = keccak256(bytes(indexId));
        if (vaultOf[key] != address(0)) revert AlreadyPublished(indexId);
        vault = new MandateVault(MandateVault.Params({
            name: name, symbol: symbol, creator: msg.sender, usdc: usdc, oracle: oracle, venue: venue,
            tokens: tokens, targetBps: targetBps, rules: rules
        }));
        vaultOf[key] = address(vault);
        allVaults.push(address(vault));
        emit VaultCreated(indexId, address(vault), msg.sender);
    }

    function vaultCount() external view returns (uint256) {
        return allVaults.length;
    }
}
