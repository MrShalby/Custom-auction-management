# Database Schema - Society League Auction

The backend utilizes a local SQLite database file located at `server/database/auction.db`. 

## Entity-Relationship Schema

```mermaid
erDiagram
    teams {
        INTEGER id PK
        TEXT name
        TEXT captain_name
        TEXT vice_captain_name
        INTEGER starting_balance
        INTEGER remaining_balance
        INTEGER max_players
        DATETIME created_at
    }

    players {
        INTEGER id PK
        TEXT name
        TEXT role
        INTEGER base_price
        TEXT status
        INTEGER sold_to_team_id FK
        INTEGER sold_price
        TEXT image_url
        TEXT notes
        DATETIME created_at
    }

    bids {
        INTEGER id PK
        INTEGER player_id FK
        INTEGER team_id FK
        INTEGER amount
        DATETIME created_at
    }

    auction_settings {
        INTEGER id PK
        TEXT league_name
        INTEGER starting_balance
        INTEGER min_bid
        INTEGER bid_increment
        INTEGER max_players_per_team
        TEXT auction_status
        INTEGER current_player_id FK
        INTEGER current_highest_bid
        INTEGER current_highest_team_id FK
    }

    auction_events {
        INTEGER id PK
        TEXT event_type
        INTEGER player_id FK
        INTEGER team_id FK
        INTEGER amount
        TEXT description
        DATETIME created_at
    }

    teams ||--o{ players : "buys"
    players ||--o{ bids : "receives"
    teams ||--o{ bids : "places"
    players ||--o{ auction_events : "involves"
    teams ||--o{ auction_events : "involves"
```

## Table Specifications

### 1. `teams`
Tracks the participating team data, pre-assigned captains, and budget purse:
*   `id` (INTEGER PRIMARY KEY AUTOINCREMENT): Unique identifier.
*   `name` (TEXT NOT NULL): Unique team name.
*   `captain_name` (TEXT NOT NULL): Assigned team captain.
*   `vice_captain_name` (TEXT NOT NULL): Assigned team vice-captain.
*   `starting_balance` (INTEGER NOT NULL DEFAULT 500000): Purse allocated.
*   `remaining_balance` (INTEGER NOT NULL DEFAULT 500000): Purse remaining.
*   `max_players` (INTEGER NOT NULL DEFAULT 11): Max roster limit.
*   `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP): Timestamp created.

### 2. `players`
Maintains candidate info and draft status:
*   `id` (INTEGER PRIMARY KEY AUTOINCREMENT): Unique identifier.
*   `name` (TEXT NOT NULL): Candidate name.
*   `role` (TEXT NOT NULL): Candidate role ('Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper').
*   `base_price` (INTEGER NOT NULL DEFAULT 10000): Starting bidding price.
*   `status` (TEXT NOT NULL DEFAULT 'available'): Draft status ('available', 'sold', 'unsold').
*   `sold_to_team_id` (INTEGER REFERENCES teams(id) ON DELETE SET NULL): Drafted team ID.
*   `sold_price` (INTEGER): Final purchase price.
*   `image_url` (TEXT): Avatar image path.
*   `notes` (TEXT): Descriptive notes.
*   `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP): Timestamp.

### 3. `bids`
Records individual transaction bids during live rounds:
*   `id` (INTEGER PRIMARY KEY AUTOINCREMENT): Unique identifier.
*   `player_id` (INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE): Player being bid on.
*   `team_id` (INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE): Team bidding.
*   `amount` (INTEGER NOT NULL): Bid value.
*   `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP): Timestamp.

### 4. `auction_settings`
Single-row configuration parameters and live tracking indices:
*   `id` (INTEGER PRIMARY KEY AUTOINCREMENT): ID (value `1` tracks active settings).
*   `league_name` (TEXT NOT NULL DEFAULT 'Society Premier League'): League Title.
*   `starting_balance` (INTEGER NOT NULL DEFAULT 500000): purse allocator.
*   `min_bid` (INTEGER NOT NULL DEFAULT 10000): Default base price.
*   `bid_increment` (INTEGER NOT NULL DEFAULT 5000): Minimum bid increments.
*   `max_players_per_team` (INTEGER NOT NULL DEFAULT 11): Squad cap.
*   `auction_status` (TEXT NOT NULL DEFAULT 'not_started'): Current phase ('not_started', 'active', 'paused', 'completed').
*   `current_player_id` (INTEGER REFERENCES players(id) ON DELETE SET NULL): Active drafting player.
*   `current_highest_bid` (INTEGER DEFAULT 0): Leading bid.
*   `current_highest_team_id` (INTEGER REFERENCES teams(id) ON DELETE SET NULL): Leading bidder team.

### 5. `auction_events`
Audit trail of actions to support log screens and undo logic:
*   `id` (INTEGER PRIMARY KEY AUTOINCREMENT): Unique identifier.
*   `event_type` (TEXT NOT NULL): Event category ('bid', 'sold', 'unsold', 'undo', 'reset', 'start', 'next-player').
*   `player_id` (INTEGER REFERENCES players(id) ON DELETE SET NULL): Player involved.
*   `team_id` (INTEGER REFERENCES teams(id) ON DELETE SET NULL): Team involved.
*   `amount` (INTEGER): Transaction amount.
*   `description` (TEXT): Readable history description.
*   `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP): Timestamp.
