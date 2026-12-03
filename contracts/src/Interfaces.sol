// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice USD price of one whole token (1e18 base units), scaled to 18 decimals.
interface IPriceOracle {
    function priceOf(address token) external view returns (uint256);
}

/// @notice The single venue a vault may trade on. It swaps `amountIn` of `tokenIn` held by the caller
///         and sends at least `minOut` of `tokenOut` back to the caller.
interface ISwapVenue {
    function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut) external returns (uint256 out);
}
