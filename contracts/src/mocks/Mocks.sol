// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IPriceOracle, ISwapVenue} from "../Interfaces.sol";

// Testnet stand-ins. None of these are for mainnet: prices are set by hand and the venue prints tokens.

/// @notice Test token the owner and approved minters (the mock venue) can mint.
contract MockToken is ERC20, Ownable {
    uint8 private immutable _decimals;
    mapping(address => bool) public minter;

    constructor(string memory name, string memory symbol, uint8 decimals_) ERC20(name, symbol) Ownable(msg.sender) {
        _decimals = decimals_;
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function setMinter(address account, bool allowed) external onlyOwner {
        minter[account] = allowed;
    }

    function mint(address to, uint256 amount) external {
        require(minter[msg.sender] || msg.sender == owner(), "not minter");
        _mint(to, amount);
    }
}

/// @notice Test USDC with a public faucet capped per call, so demo users can fund a wallet.
contract MockUSDC is MockToken {
    uint256 public constant FAUCET_LIMIT = 10_000e6;

    constructor() MockToken("Mandate Test USDC", "tUSDC", 6) {}

    function faucet(uint256 amount) external {
        require(amount <= FAUCET_LIMIT, "faucet limit");
        _mint(msg.sender, amount);
    }
}

contract MockOracle is IPriceOracle, Ownable {
    mapping(address => uint256) public price;

    event PriceSet(address indexed token, uint256 price);

    constructor() Ownable(msg.sender) {}

    function setPrice(address token, uint256 usdPrice18) public onlyOwner {
        price[token] = usdPrice18;
        emit PriceSet(token, usdPrice18);
    }

    function setPrices(address[] calldata tokens, uint256[] calldata prices) external onlyOwner {
        for (uint256 i; i < tokens.length; ++i) setPrice(tokens[i], prices[i]);
    }

    function priceOf(address token) external view returns (uint256) {
        return price[token];
    }
}

/// @notice Swaps USDC and stock tokens at the oracle price, minting what it pays out. `haircutBps` lets tests
///         simulate a venue that quotes worse than the oracle.
contract MockSwap is ISwapVenue, Ownable {
    using SafeERC20 for IERC20;

    MockToken public immutable usdc;
    IPriceOracle public immutable oracle;
    uint256 public haircutBps;

    constructor(MockToken usdc_, IPriceOracle oracle_) Ownable(msg.sender) {
        usdc = usdc_;
        oracle = oracle_;
    }

    function setHaircut(uint256 bps) external onlyOwner {
        haircutBps = bps;
    }

    function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut) external returns (uint256 out) {
        require(tokenIn != tokenOut, "same token");
        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        uint256 scale = 10 ** (18 - usdc.decimals());
        if (tokenIn == address(usdc)) {
            out = amountIn * scale * 1e18 / oracle.priceOf(tokenOut);
        } else if (tokenOut == address(usdc)) {
            out = amountIn * oracle.priceOf(tokenIn) / 1e18 / scale;
        } else {
            revert("USDC pairs only");
        }
        out = out * (10_000 - haircutBps) / 10_000;
        require(out >= minOut, "slippage");
        MockToken(tokenOut).mint(msg.sender, out);
    }
}
