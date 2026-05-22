const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { getDb } = require('../database/db');

const VALID_GENRES = ['Acción', 'Drama', 'Sci-Fi', 'Thriller', 'Crimen', 'Aventura', 'Comedia', 'Romance', 'Terror', 'Animación'];

// Validation rules for create/update
const movieValidation = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required.')
    .isLength({ min: 1, max: 200 }).withMessage('Title must be between 1 and 200 characters.')
    .escape(),
  body('genre')
    .trim()
    .notEmpty().withMessage('Genre is required.')
    .isIn(VALID_GENRES).withMessage('Invalid genre.'),
  body('year')
    .isInt({ min: 1888, max: new Date().getFullYear() + 5 })
    .withMessage('Year must be a valid movie year.'),
  body('director')
    .trim()
    .notEmpty().withMessage('Director is required.')
    .isLength({ min: 1, max: 200 }).withMessage('Director name must be between 1 and 200 characters.')
    .escape(),
  body('synopsis')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 2000 }).withMessage('Synopsis must be at most 2000 characters.')
    .escape(),
  body('poster_url')
    .optional({ nullable: true })
    .trim()
    .isURL({ require_protocol: true }).withMessage('Poster URL must be a valid URL.')
    .isLength({ max: 500 }).withMessage('Poster URL must be at most 500 characters.'),
];

// GET /api/movies
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = getDb();
    const { search, genre } = req.query;

    let query = 'SELECT * FROM movies WHERE 1=1';
    const params = [];

    if (search && search.trim()) {
      query += ' AND (title LIKE ? OR director LIKE ?)';
      const searchTerm = `%${search.trim()}%`;
      params.push(searchTerm, searchTerm);
    }

    if (genre && genre.trim() && genre.trim() !== 'Todos') {
      query += ' AND genre = ?';
      params.push(genre.trim());
    }

    query += ' ORDER BY created_at DESC';

    const movies = db.prepare(query).all(...params);
    return res.json({ movies });
  } catch (err) {
    console.error('[Movies] GET / error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/movies/:id
router.get(
  '/:id',
  authenticateToken,
  [param('id').isInt({ min: 1 }).withMessage('Invalid movie ID.')],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    try {
      const db = getDb();
      const movie = db.prepare('SELECT * FROM movies WHERE id = ?').get(req.params.id);

      if (!movie) {
        return res.status(404).json({ error: 'Movie not found.' });
      }

      return res.json({ movie });
    } catch (err) {
      console.error('[Movies] GET /:id error:', err);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

// POST /api/movies
router.post('/', authenticateToken, movieValidation, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  try {
    const db = getDb();
    const { title, genre, year, director, synopsis, poster_url } = req.body;
    const sku = 'MOV-' + Date.now();

    const result = db.prepare(`
      INSERT INTO movies (sku, title, genre, year, director, synopsis, poster_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(sku, title, genre, year, director, synopsis || null, poster_url || null);

    const newMovie = db.prepare('SELECT * FROM movies WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ message: 'Movie created successfully.', movie: newMovie });
  } catch (err) {
    console.error('[Movies] POST / error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// PUT /api/movies/:id
router.put(
  '/:id',
  authenticateToken,
  [param('id').isInt({ min: 1 }).withMessage('Invalid movie ID.'), ...movieValidation],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    try {
      const db = getDb();
      const { title, genre, year, director, synopsis, poster_url } = req.body;

      const existing = db.prepare('SELECT id FROM movies WHERE id = ?').get(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Movie not found.' });
      }

      db.prepare(`
        UPDATE movies
        SET title = ?, genre = ?, year = ?, director = ?, synopsis = ?, poster_url = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(title, genre, year, director, synopsis || null, poster_url || null, req.params.id);

      const updated = db.prepare('SELECT * FROM movies WHERE id = ?').get(req.params.id);
      return res.json({ message: 'Movie updated successfully.', movie: updated });
    } catch (err) {
      console.error('[Movies] PUT /:id error:', err);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

// DELETE /api/movies/:id
router.delete(
  '/:id',
  authenticateToken,
  [param('id').isInt({ min: 1 }).withMessage('Invalid movie ID.')],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    try {
      const db = getDb();
      const existing = db.prepare('SELECT id FROM movies WHERE id = ?').get(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Movie not found.' });
      }

      db.prepare('DELETE FROM movies WHERE id = ?').run(req.params.id);
      return res.json({ message: 'Movie deleted successfully.' });
    } catch (err) {
      console.error('[Movies] DELETE /:id error:', err);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

module.exports = router;
