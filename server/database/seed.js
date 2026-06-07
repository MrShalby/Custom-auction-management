import db from './db.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runSeed() {
  console.log('--- Starting Database Seeding ---');

  try {
    // Drop existing tables to ensure clean state
    db.exec(`
      DROP TABLE IF EXISTS auction_events;
      DROP TABLE IF EXISTS auction_settings;
      DROP TABLE IF EXISTS bids;
      DROP TABLE IF EXISTS players;
      DROP TABLE IF EXISTS teams;
    `);
    console.log('Dropped existing tables.');

    // Execute schema definitions
    const schemaPath = path.resolve(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schemaSql);
    console.log('Recreated tables using schema.sql.');

    // Insert Default Teams
    const insertTeam = db.prepare(`
      INSERT INTO teams (name, captain_name, vice_captain_name, starting_balance, remaining_balance, max_players)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const teams = [
      ['Royal Strikers', 'Aayush', 'TBD', 500000, 500000, 11],
      ['Thunder Warriors', 'Vansh', 'TBD', 500000, 500000, 11],
      ['Blue Panthers', 'Tirth khovo', 'TBD', 500000, 500000, 11],
      ['Golden Eagles', 'Jay', 'TBD', 500000, 500000, 11]
    ];

    for (const team of teams) {
      insertTeam.run(...team);
    }
    console.log(`Inserted ${teams.length} teams.`);

    // Insert Default Auction Settings
    db.prepare(`
      INSERT INTO auction_settings (league_name, starting_balance, min_bid, bid_increment, max_players_per_team, auction_status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Society Premier League', 500000, 10000, 5000, 11, 'not_started');
    console.log('Inserted default auction settings.');

    // Insert Players List
    const insertPlayer = db.prepare(`
      INSERT INTO players (name, role, base_price, status, image_url, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const players = [
      ['Tirth Tabbu', 'All-rounder', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=TirthTabbu', 'Capable all-rounder, middle order batsman.'],
      ['Rahul', 'Batsman', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Rahul', 'Consistent batsman, solid defence.'],
      ['Raj', 'Bowler', 10000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Raj', 'Line and length medium pacer.'],
      ['Tirth Rami', 'Batsman', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=TirthRami', 'Opening batsman with explosive power.'],
      ['Ansh', 'All-rounder', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Ansh', 'Handy spinner and lower order batsman.'],
      ['Dhyey', 'Bowler', 25000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Dhyey', 'Fast bowler, wicket taker in powerplay.'],
      ['Madhu', 'Wicketkeeper', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Madhu', 'Swift behind the stumps, reliable lower-order bat.'],
      ['Brijesh', 'Batsman', 10000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Brijesh', 'Solid anchor, anchor batsman.'],
      ['Pragnesh', 'Bowler', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Pragnesh', 'Leg spinner with good control.'],
      ['Kratu Raval', 'All-rounder', 30000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Kratu', 'Top-tier all-rounder, hard hitter.'],
      ['Dron (Gotu)', 'Batsman', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Dron', 'Dynamic batsman, high strike rate.'],
      ['Ronak', 'Bowler', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Ronak', 'Inswing bowler, effective in death overs.'],
      ['Maharaj', 'Wicketkeeper', 25000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Maharaj', 'Excellent glovesmanship, aggressive hitter.'],
      ['Zenil', 'All-rounder', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Zenil', 'Off-spin bowler and reliable batsman.'],
      ['Nisarg', 'Batsman', 10000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Nisarg', 'Technically sound batsman.'],
      ['Harsh (A-8)', 'Bowler', 30000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=HarshA8', 'Express pace bowler, match winner.'],
      ['Kishor', 'Batsman', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Kishor', 'Middle-order batsman, good strike rotation.'],
      ['Shubham', 'Wicketkeeper', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Shubham', 'Top order keeper-batsman.'],
      ['Harsh (E-4)', 'All-rounder', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=HarshE4', 'Left-arm spinner and handy builder.'],
      ['Kush', 'Bowler', 25000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Kush', 'Seam bowler with deceptive slower balls.'],
      ['Vishesh', 'Batsman', 10000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Vishesh', 'Steady batsman, good runner.'],
      ['Rahul (B-7)', 'All-rounder', 30000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=RahulB7', 'Hard-hitting finisher and medium-fast bowler.'],
      ['Tirth (Kaliyo)', 'Bowler', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=TirthKaliyo', 'Wicket-taking spinner, flight specialist.'],
      ['Harshil', 'Wicketkeeper', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Harshil', 'Nimble keeper, lower-order contribution.'],
      ['Dhruv', 'Batsman', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Dhruv', 'Aggressive top-order batsman.'],
      ['Harsh (bikepoint)', 'All-rounder', 25000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=HarshBikepoint', 'Power hitting all-rounder.'],
      ['Ankur', 'Bowler', 10000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Ankur', 'Swing bowler, accurate lines.'],
      ['Deepu', 'Batsman', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Deepu', 'Reliable anchor batsman.'],
      ['Kshitij (chintu)', 'Wicketkeeper', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Kshitij', 'Clean hitter, good glovework.'],
      ['Vishal Rathod', 'All-rounder', 25000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Vishal', 'All-round performance, spinner.'],
      ['Rahul Patel', 'Bowler', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=RahulPatel', 'Consistent medium pacer.'],
      ['Jaksh Gandhi', 'Batsman', 30000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Jaksh', 'Premium batsman, heavy scorer.'],
      ['Jainesh Patadiya', 'All-rounder', 20000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Jainesh', 'Effective bowler and useful batsman.'],
      ['Kush TT', 'Wicketkeeper', 15000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=KushTT', 'Agile keeper, quick reflexes.'],
      ['Kalpesh Bhajiyo', 'Bowler', 10000, 'available', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Kalpesh', 'Tricky bowler, difficult to read.']
    ];

    for (const player of players) {
      insertPlayer.run(...player);
    }
    console.log(`Inserted ${players.length} players.`);

    // Log success
    console.log('Database seeded successfully!');
    console.log('--- Database Seeding Complete ---');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

// Execute if run directly
runSeed();
export default runSeed;
