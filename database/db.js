const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'cinema.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDb() {
  const database = getDb();

  // Create users table
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create movies table
  database.exec(`
    CREATE TABLE IF NOT EXISTS movies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      genre TEXT NOT NULL,
      year INTEGER NOT NULL,
      director TEXT NOT NULL,
      synopsis TEXT,
      poster_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed admin user if not exists
  const existingAdmin = database.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!existingAdmin) {
    const passwordHash = bcrypt.hashSync('Admin123!', 12);
    database.prepare(
      'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)'
    ).run('admin', passwordHash, 'admin');
    console.log('[DB] Default admin user created.');
  }

  // Seed movies if table is empty
  const movieCount = database.prepare('SELECT COUNT(*) as count FROM movies').get();
  if (movieCount.count === 0) {
    const insertMovie = database.prepare(`
      INSERT INTO movies (sku, title, genre, year, director, synopsis, poster_url)
      VALUES (@sku, @title, @genre, @year, @director, @synopsis, @poster_url)
    `);

    const movies = [
      {
        sku: 'MOV-001',
        title: 'The Dark Knight',
        genre: 'Acción',
        year: 2008,
        director: 'Christopher Nolan',
        synopsis: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.',
        poster_url: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg'
      },
      {
        sku: 'MOV-002',
        title: 'Inception',
        genre: 'Sci-Fi',
        year: 2010,
        director: 'Christopher Nolan',
        synopsis: 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.',
        poster_url: 'https://image.tmdb.org/t/p/w500/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg'
      },
      {
        sku: 'MOV-003',
        title: 'Interstellar',
        genre: 'Sci-Fi',
        year: 2014,
        director: 'Christopher Nolan',
        synopsis: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.',
        poster_url: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg'
      },
      {
        sku: 'MOV-004',
        title: 'Pulp Fiction',
        genre: 'Crimen',
        year: 1994,
        director: 'Quentin Tarantino',
        synopsis: 'The lives of two mob hitmen, a boxer, a gangster and his wife, and a pair of diner bandits intertwine in four tales of violence and redemption.',
        poster_url: 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg'
      },
      {
        sku: 'MOV-005',
        title: 'The Matrix',
        genre: 'Sci-Fi',
        year: 1999,
        director: 'Lana Wachowski',
        synopsis: 'A computer hacker learns from mysterious rebels about the true nature of his reality and his role in the war against its controllers.',
        poster_url: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg'
      },
      {
        sku: 'MOV-006',
        title: 'Fight Club',
        genre: 'Drama',
        year: 1999,
        director: 'David Fincher',
        synopsis: 'An insomniac office worker and a devil-may-care soapmaker form an underground fight club that evolves into something much, much more.',
        poster_url: 'https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg'
      },
      {
        sku: 'MOV-007',
        title: 'Goodfellas',
        genre: 'Crimen',
        year: 1990,
        director: 'Martin Scorsese',
        synopsis: 'The story of Henry Hill and his life in the mob, covering his relationship with his wife Karen Hill and his mob partners Jimmy Conway and Tommy DeVito.',
        poster_url: 'https://image.tmdb.org/t/p/w500/aKuFiU82s5ISJpGZp7YkIr3kCUd.jpg'
      },
      {
        sku: 'MOV-008',
        title: 'The Godfather',
        genre: 'Crimen',
        year: 1972,
        director: 'Francis Ford Coppola',
        synopsis: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant son.',
        poster_url: 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsLegHnDmYM5M.jpg'
      },
      {
        sku: 'MOV-009',
        title: 'Blade Runner 2049',
        genre: 'Sci-Fi',
        year: 2017,
        director: 'Denis Villeneuve',
        synopsis: 'A young blade runner\'s discovery of a long-buried secret leads him to track down former blade runner Rick Deckard, who\'s been missing for thirty years.',
        poster_url: 'https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg'
      },
      {
        sku: 'MOV-010',
        title: 'Dune',
        genre: 'Aventura',
        year: 2021,
        director: 'Denis Villeneuve',
        synopsis: 'Feature adaptation of Frank Herbert\'s science fiction novel about the son of a noble family entrusted with the protection of the most valuable asset in the galaxy.',
        poster_url: 'https://image.tmdb.org/t/p/w500/d5NXSklpcKp8ROFf1QgRbAHGmU.jpg'
      },
      {
        sku: 'MOV-011',
        title: 'Se7en',
        genre: 'Thriller',
        year: 1995,
        director: 'David Fincher',
        synopsis: 'Two detectives, a rookie and a veteran, hunt a serial killer who uses the seven deadly sins as his motives.',
        poster_url: 'https://placehold.co/300x450/0B1326/E11D48?text=Se7en'
      },
      {
        sku: 'MOV-012',
        title: 'The Silence of the Lambs',
        genre: 'Thriller',
        year: 1991,
        director: 'Jonathan Demme',
        synopsis: 'A young F.B.I. cadet must receive the help of an incarcerated and manipulative cannibal killer to help catch another serial killer.',
        poster_url: 'https://placehold.co/300x450/0B1326/E11D48?text=Silence+of+the+Lambs'
      }
    ];

    const insertMany = database.transaction((items) => {
      for (const item of items) insertMovie.run(item);
    });
    insertMany(movies);
    console.log('[DB] Seeded 12 movies.');
  }

  console.log('[DB] Database initialized successfully.');
  return database;
}

module.exports = { getDb, initDb };
