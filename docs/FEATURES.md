# Application Features - Society League Auction

The Society League Auction Web Application is a local-only, real-time draft manager designed to run society cricket league auctions. 

Here is a detailed breakdown of all implemented features:

## 1. Real-time Bidding Room & Projector View (`/auction`)
*   **Split projector-friendly dashboard:** Organized for high-visibility display when connected to an external TV or projector screen.
*   **Giant Active Player Card:** Displays player profile photo (dynamic high-res avatars based on name seeds), roles, base prices, and descriptions.
*   **Massive Leading Bid panel:** Highlights the active leading bid price and shows the winning team name with its captain's name.
*   **Real-time sync:** Powered by Socket.IO, any bid placed or change in state updates all connected browser screens instantly without manual refreshes.
*   **Draft Stamps:** Visual stamp overlays ("SOLD" in green, "UNSOLD" in red) display on the player card immediately upon drafting, preserving the winning stats on screen until the admin selects the next candidate.

## 2. Integrated Admin Control Panel
*   **Winning team selection:** After clicking Sold, admins choose an eligible team using its balance and squad size.
*   **One-click automatic increments:** Places the next valid bid by automatically calculating the sum of the leading bid and the set bid increment (e.g. +5,000 Coins).
*   **Custom bid override:** Inputs custom bid values for rapid bid jumps (automatically validates if the bid satisfies minimum increment boundaries).
*   **Safety checks & constraints:** Bidding is disabled automatically if:
    *   No team has sufficient purse balance and an open squad slot.
    *   The chosen winning team has reached its roster limit.
    *   The bid is lower than the required minimum step.
*   **Interactive draft controls:**
    *   `SOLD`: Deducts the winning bid from the team purse, assigns the player to the team roster, and prints an audit log.
    *   `UNSOLD`: Flags the active candidate as unsold.
    *   `NEXT PLAYER`: Auto-advances to the next available player in the database pool.
    *   `UNDO`: A powerful logging feature that reverses the last transaction, returning drafted players to 'available' status and restoring team balances.
    *   `RESET`: Wipes transaction logs, resets all team balances, and releases all players to start over (safeguarded by a warning confirmation dialog).

## 3. Squad Roster Tracking (`/teams`)
*   **Visual team cards:** Displays a clean responsive card for each league team.
*   **Dynamic Purse & Roster meters:** Displays double progress bars tracking remaining balance vs starting balance, and squad slots filled vs maximum size.
*   **Pre-assigned leaders:** Displays assigned captains and vice-captains.
*   **Expandable squad listings:** Lists all drafted players, their roles, and their purchase prices.

## 4. Player Pool Manager (`/players`)
*   **CRUD interface:** Support for adding, editing, and deleting candidate records directly through modally guided inputs.
*   **Search bar:** Searches players by name or role instantly.
*   **Status filters:** Filters players into Available pool, Sold list, and Unsold list categories for organized tracking.

## 5. Final Report Sheets & Printing (`/results`)
*   **Comprehensive draft sheets:** Compiles individual roster tables for each team, listing drafted members, roles, base prices, and final sales amounts.
*   **Unsold candidate pool:** Lists all candidates who went unsold.
*   **Audit logs:** Prints a chronologically reverse-sorted log sheet of all draft activities (bids, sales, passes, resets).
*   **Print-ready style sheets:** Integrates tailored print overrides (`@media print`). Hides sidebars, headers, and dashboard widgets, turning the report into a clean, black-and-white grid layout when printing using the browser's native print menu (`window.print()`).
