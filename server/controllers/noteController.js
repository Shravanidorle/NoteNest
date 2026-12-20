const { Note, ALLOWED_CATEGORIES, NOTE_LIMITS } = require('../models/Note');

const MAX_SEARCH_LENGTH = 200;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 9;
const MAX_LIMIT = 100;

/**
 * Escapes regex metacharacters so user search input is treated as literal text
 * (prevents regex syntax errors and ReDoS attacks).
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Parses a query-string boolean ("true" | "false").
 * Returns undefined if not provided or not a valid boolean string.
 */
const parseBooleanQuery = (value) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

/**
 * Cleans and validates incoming tags:
 * trims, lowercases, strips leading "#", deduplicates, and checks limits.
 */
const normalizeTags = (rawTags) => {
  if (rawTags === undefined) return { tags: undefined };
  if (!Array.isArray(rawTags)) {
    return { error: 'Tags must be an array of strings.' };
  }

  const unique = [];
  for (const item of rawTags) {
    if (typeof item !== 'string') {
      return { error: 'Each tag must be a string.' };
    }
    const cleaned = item.trim().toLowerCase().replace(/^#+/, '');
    if (!cleaned) continue;
    if (cleaned.length > NOTE_LIMITS.TAG_LENGTH_MAX) {
      return {
        error: `Each tag must be ${NOTE_LIMITS.TAG_LENGTH_MAX} characters or fewer.`,
      };
    }
    if (!unique.includes(cleaned)) {
      unique.push(cleaned);
    }
  }

  if (unique.length > NOTE_LIMITS.TAGS_MAX) {
    return { error: `You can add up to ${NOTE_LIMITS.TAGS_MAX} tags per note.` };
  }

  return { tags: unique };
};

/**
 * Creates a small Error carrying an HTTP statusCode for centralized handling.
 */
const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * POST /api/notes
 * Creates a new note with allow-listed fields only.
 */
const createNote = async (req, res, next) => {
  try {
    const { title, content, category, tags } = req.body || {};

    if (typeof title !== 'string' || !title.trim()) {
      return next(createHttpError(400, 'Title is required.'));
    }

    const { tags: normalizedTags, error: tagError } = normalizeTags(tags);
    if (tagError) {
      return next(createHttpError(400, tagError));
    }

    const note = await Note.create({
      title: title.trim(),
      content: typeof content === 'string' ? content : '',
      category: category || 'Uncategorized',
      tags: normalizedTags || [],
    });

    return res.status(201).json({
      success: true,
      message: 'Note created successfully.',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/notes
 * Retrieves notes with backend search, filtering, pinned-first sorting, and pagination.
 * Defaults to active notes (isTrashed: false, isArchived: false) unless specified.
 */
const getNotes = async (req, res, next) => {
  try {
    const {
      q,
      category,
      tag,
      isPinned,
      isFavorite,
      isArchived,
      isTrashed,
      page,
      limit,
    } = req.query;

    const filter = {};

    // Lifecycle filters
    const parsedTrashed = parseBooleanQuery(isTrashed);
    const parsedArchived = parseBooleanQuery(isArchived);

    if (parsedTrashed === true) {
      filter.isTrashed = true;
    } else {
      filter.isTrashed = false;
      filter.isArchived = parsedArchived !== undefined ? parsedArchived : false;
    }

    // Optional pin & favourite filters
    const parsedPinned = parseBooleanQuery(isPinned);
    if (parsedPinned !== undefined) {
      filter.isPinned = parsedPinned;
    }

    const parsedFavorite = parseBooleanQuery(isFavorite);
    if (parsedFavorite !== undefined) {
      filter.isFavorite = parsedFavorite;
    }

    // Optional category filter
    if (typeof category === 'string' && category.trim()) {
      const cat = category.trim();
      if (!ALLOWED_CATEGORIES.includes(cat)) {
        return next(createHttpError(400, `"${cat}" is not a valid category.`));
      }
      filter.category = cat;
    }

    // Optional tag filter
    if (typeof tag === 'string' && tag.trim()) {
      filter.tags = tag.trim().toLowerCase().replace(/^#+/, '');
    }

    // Backend search across title, content, and tags
    if (typeof q === 'string' && q.trim()) {
      const safeTerm = escapeRegex(q.trim().slice(0, MAX_SEARCH_LENGTH));
      const regex = new RegExp(safeTerm, 'i');
      filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
    }

    // Safe pagination values
    const pageNum = Math.max(DEFAULT_PAGE, Number.parseInt(page, 10) || DEFAULT_PAGE);
    const limitNum = Math.min(
      MAX_LIMIT,
      Math.max(1, Number.parseInt(limit, 10) || DEFAULT_LIMIT)
    );
    const skip = (pageNum - 1) * limitNum;

    // Run listing query and count in parallel for better latency
    const [notes, total] = await Promise.all([
      Note.find(filter)
        .sort({ isPinned: -1, updatedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Note.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limitNum));

    return res.status(200).json({
      success: true,
      data: notes,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1 && total > 0,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/notes/tags
 * Returns sorted unique tags used by active notes (for the frontend filter dropdown).
 */
const getActiveTags = async (req, res, next) => {
  try {
    const tags = await Note.distinct('tags', {
      isTrashed: false,
      isArchived: false,
    });
    tags.sort((a, b) => a.localeCompare(b));

    return res.status(200).json({
      success: true,
      data: tags,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/notes/:id
 * Retrieves a single note by its ObjectId.
 */
const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id).lean();
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }

    return res.status(200).json({
      success: true,
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/notes/:id
 * Updates editable note fields only (prevents overwriting lifecycle flags).
 */
const updateNote = async (req, res, next) => {
  try {
    const { title, content, category, tags } = req.body || {};
    const updates = {};

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return next(createHttpError(400, 'Title cannot be empty.'));
      }
      updates.title = title.trim();
    }

    if (content !== undefined) {
      if (typeof content !== 'string') {
        return next(createHttpError(400, 'Content must be a string.'));
      }
      updates.content = content;
    }

    if (category !== undefined) {
      updates.category = category;
    }

    if (tags !== undefined) {
      const { tags: normalizedTags, error: tagError } = normalizeTags(tags);
      if (tagError) {
        return next(createHttpError(400, tagError));
      }
      updates.tags = normalizedTags;
    }

    if (Object.keys(updates).length === 0) {
      return next(createHttpError(400, 'No valid fields provided to update.'));
    }

    const updatedNote = await Note.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedNote) {
      return next(createHttpError(404, 'Note not found.'));
    }

    return res.status(200).json({
      success: true,
      message: 'Note updated successfully.',
      data: updatedNote,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/notes/:id
 * Soft-deletes a note by moving it to Trash (unpins and unarchives automatically).
 */
const softDeleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }
    if (note.isTrashed) {
      return next(createHttpError(400, 'Note is already in Trash.'));
    }

    note.isTrashed = true;
    note.isPinned = false;
    note.isArchived = false;
    await note.save();

    return res.status(200).json({
      success: true,
      message: 'Note moved to Trash.',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/notes/:id/pin
 * Toggles pinned state (allowed for active notes only).
 */
const togglePin = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }
    if (note.isTrashed || note.isArchived) {
      return next(
        createHttpError(400, 'Only active notes can be pinned or unpinned.')
      );
    }

    note.isPinned = !note.isPinned;
    await note.save();

    return res.status(200).json({
      success: true,
      message: note.isPinned ? 'Note pinned.' : 'Note unpinned.',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/notes/:id/favorite
 * Toggles favourite state (disallowed for trashed notes).
 */
const toggleFavorite = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }
    if (note.isTrashed) {
      return next(createHttpError(400, 'Cannot favourite a note in Trash.'));
    }

    note.isFavorite = !note.isFavorite;
    await note.save();

    return res.status(200).json({
      success: true,
      message: note.isFavorite
        ? 'Added to Favourites.'
        : 'Removed from Favourites.',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/notes/:id/archive
 * Moves an active note to Archive (automatically unpins it).
 */
const archiveNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }
    if (note.isTrashed) {
      return next(createHttpError(400, 'Restore the note from Trash before archiving.'));
    }
    if (note.isArchived) {
      return next(createHttpError(400, 'Note is already archived.'));
    }

    note.isArchived = true;
    note.isPinned = false;
    await note.save();

    return res.status(200).json({
      success: true,
      message: 'Note moved to Archive.',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/notes/:id/restore
 * Restores an archived note back to active All Notes.
 */
const restoreFromArchive = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }
    if (note.isTrashed) {
      return next(
        createHttpError(400, 'Use the Trash restore endpoint for trashed notes.')
      );
    }
    if (!note.isArchived) {
      return next(createHttpError(400, 'Note is not archived.'));
    }

    note.isArchived = false;
    await note.save();

    return res.status(200).json({
      success: true,
      message: 'Note restored to All Notes.',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/notes/:id/trash/restore
 * Restores a trashed note back to active All Notes.
 */
const restoreFromTrash = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }
    if (!note.isTrashed) {
      return next(createHttpError(400, 'Note is not in Trash.'));
    }

    note.isTrashed = false;
    await note.save();

    return res.status(200).json({
      success: true,
      message: 'Note restored from Trash.',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/notes/:id/permanent
 * Permanently deletes a note from MongoDB.
 * Requires the note to be in Trash first as a safeguard against data loss.
 */
const permanentDeleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return next(createHttpError(404, 'Note not found.'));
    }
    if (!note.isTrashed) {
      return next(
        createHttpError(400, 'Move the note to Trash before permanently deleting it.')
      );
    }

    await Note.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Note permanently deleted.',
      data: { _id: req.params.id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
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
};
