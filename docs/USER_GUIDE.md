# Admin User Guide - Society League Auction Portal

This guide provides a step-by-step walkthrough for the administrator to manage a society league cricket draft.

---

## Step 1: Booting Up the Application
1.  Open your terminal in the project root folder (`d:\projects\local-auction`).
2.  Install dependencies across workspaces by running:
    ```bash
    npm run setup
    ```
3.  Reset and populate the database with default teams and players by running:
    ```bash
    npm run seed
    ```
4.  Start the backend API and frontend Vite development server concurrently by executing:
    ```bash
    npm run dev
    ```
5.  Open your browser and navigate to the local portal:
    *   **Frontend dashboard:** `http://localhost:5173`
    *   **Backend server checks:** `http://localhost:5000/api/health`

---

## Step 2: Customizing Rules & Registering Teams
1.  On the sidebar, select **Settings & Setup**.
2.  Under **League Parameters**, you can change:
    *   The League Title (e.g. "Society Premier League").
    *   Starting purse budget (default 500,000 Coins).
    *   Minimum starting bid and increment step (default 5,000 Coins).
    *   Maximum squad size (default 11).
3.  Click **Save Settings** to persist your changes.
4.  In the **Registered Teams** panel, you can add new teams or edit/delete default entries. Ensure the team name, captain, and vice-captain are correctly defined.

---

## Step 3: Managing the Players Pool
1.  Select **Players Pool** from the sidebar.
2.  You will see a list of pre-seeded players with their photos, roles, base prices, and descriptions.
3.  Use the **Search Bar** to look up candidates by name or role.
4.  Use the status filter bar to narrow down the view to **Available**, **Sold**, or **Unsold** players.
5.  Click **Add Candidate** to register a new player manually. Fill out their name, role, starting base price, and description, then click **Create Player**.
6.  You can edit or delete players at any time. If a player is deleted after being sold, their purchase price is automatically refunded to their team's balance.

---

## Step 4: Running the Live Draft Rounds
1.  From the sidebar, click **Auction Room**. This is the core drafting screen.
2.  If the auction hasn't started, click **Start Live Auction** or **Next Player** to load the first candidate into the drafting circle.
3.  **To Place a Bid:**
    *   Select the bidding team from the dropdown.
    *   To place a standard increment bid, click the large gold button: `PLACE BID: X COINS`. The system auto-calculates the bid based on the current highest bid + increment step.
    *   To place a custom jump-bid (e.g. jumping directly from 50k to 100k), enter the amount in the **Custom Bid Amount** field and click **Custom Bid**.
4.  The right panel logs the transaction log in real time. The bottom panel displays remaining balances and squad counts for all participating teams.
5.  **Drafting a Player:**
    *   Once bidding concludes, click the green **SOLD** button. The player will be flagged as sold, and the purchase price is deducted from the team's balance.
    *   Click **NEXT PLAYER** to load the next candidate from the database.
6.  **Unsold Passes:** If a player receives no bids, click the red **UNSOLD** button. The player will be flagged as unsold.
7.  **Undo / Redo:** If an accidental click occurs, click the reverse arrow **Undo** button. The player will return to the active drafting circle, and the team's purse will be refunded.

---

## Step 5: Exporting and Printing Results
1.  Once all players have been drafted, navigate to **Final Results**.
2.  Here, you will find a summary of the completed drafts, listing team squads, player purchases, spent capital, remaining purses, and unsold candidates.
3.  To export or print, click **Print Report**.
4.  The browser's native print dialog will open. The styles automatically hide navigation menus, sidebar elements, and colors, providing a clean, black-and-white grid layout suitable for physical printing or saving as a PDF file.
