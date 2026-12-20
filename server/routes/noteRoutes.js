const express = require('express');
const {
  createNote,
  getNotes,
  getActiveTags,
  getNoteById,
  updateNote,
  softDeleteNote,
  togglePin,
  toggleFavorite,
  archiveNote,
  restoreFromArchive,
  restoreFromTrash,
  permanentDeleteNote,
} = require('../controllers/noteController');
const { validateObjectId } = require('../middleware/errorMiddleware');

const router = express.Router();

// Collection routes
router.route('/').post(createNote).get(getNotes);

// Must be declared BEFORE "/:id" so Express does not treat "tags" as an ObjectId
router.get('/tags', getActiveTags);

// Single-note CRUD routes (validated ObjectId)
router
  .route('/:id')
  .get(validateObjectId, getNoteById)
  .put(validateObjectId, updateNote)
  .delete(validateObjectId, softDeleteNote);

// Lifecycle & flag operations
router.patch('/:id/pin', validateObjectId, togglePin);
router.patch('/:id/favorite', validateObjectId, toggleFavorite);
router.patch('/:id/archive', validateObjectId, archiveNote);
router.patch('/:id/restore', validateObjectId, restoreFromArchive);
router.patch('/:id/trash/restore', validateObjectId, restoreFromTrash);
router.delete('/:id/permanent', validateObjectId, permanentDeleteNote);

module.exports = router;
