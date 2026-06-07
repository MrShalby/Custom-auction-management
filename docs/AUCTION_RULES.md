# League Auction Rules - Society Premier League

To ensure a fair and organized drafting process, the system automatically enforces the following auction rules:

## 1. Budget and Purse Rules
*   **Default Purser Allocation:** Each team begins the auction with a starting purse of **500,000 dummy Coins** (configurable in settings).
*   **Balance Deductions:** When a player is marked as `SOLD`, the final bid amount is instantly deducted from the remaining balance of the winning team.
*   **Insufficient Balances:** A team cannot place a bid that exceeds its current `remaining_balance`. Any attempt to place a bid above the team's remaining purse is blocked by the UI and rejected by backend validation.

## 2. Squad and Roster Constraints
*   **Pre-assigned leaders:** Captains and vice-captains are assigned before the bidding rounds begin. They do not enter the auction draft circle as available players.
*   **Roster Squad Cap:** The maximum number of players permitted per team is **11** (configurable in settings).
*   **Cap Enforcement:** The system counts the number of players already purchased by a team. If a team reaches its roster cap, the admin control panel blocks the team from placing any further bids.

## 3. Bidding Round Logic
*   **Bidding Circle Entry:** A player starts at their specified `base_price` (e.g. 10,000, 30,000, or 50,000 Coins).
*   **Bids Incrementation:**
    *   **First Bid:** The very first bid placed for a player must be **at least** the player's `base_price`.
    *   **Subsequent Bids:** Each subsequent bid must be at least the sum of the current leading bid and the set `bid_increment` (e.g. `current_highest_bid + 5,000`).
*   **Custom Bids:** Custom bids are allowed but must be greater than or equal to the minimum required bid increment.

## 4. Drafting Results
*   **Sold Status:** When the administrator clicks `SOLD`, the active player is drafted to the team holding the highest bid. Their status changes to `'sold'`, and their purchase price is locked. The player remains displayed on screen until the admin clicks `NEXT PLAYER`.
*   **Unsold Status:** If no bids are placed for a player, or the admin decides to pass, clicking `UNSOLD` flags the player status as `'unsold'`.
*   **Next Player Advance:** The admin can click `NEXT PLAYER` once a candidate is drafted or passed. The system automatically fetches the next candidate in the pool database with `'available'` status.

## 5. Rollbacks and Resets
*   **Bidding Undo:** Clicking the `UNDO` action reverses the last completed transaction (whether a player was marked sold or unsold).
    *   Reverts player status back to `'available'`.
    *   Refunds the sold price back to the team's remaining balance.
    *   Sets this player back as the active player in the bidding circle with their prior bid logs restored.
*   **Complete Re-initialization:** The `RESET` action wipes all transaction history logs, resets all team budgets to starting levels, and releases all players to `'available'`. It is protected by a safety confirmation modal.
