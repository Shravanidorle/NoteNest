const { Note, ALLOWED_CATEGORIES } = require('../models/Note');

/**
 * GET /api/dashboard/stats
 * Computes all dashboard statistics inside MongoDB using a single $facet
 * aggregation pipeline — avoids downloading every note to Node.js memory.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [result] = await Note.aggregate([
      {
        $facet: {
          active: [
            { $match: { isTrashed: false, isArchived: false } },
            { $count: 'count' },
          ],
          pinned: [
            { $match: { isTrashed: false, isArchived: false, isPinned: true } },
            { $count: 'count' },
          ],
          favorites: [
            { $match: { isTrashed: false, isArchived: false, isFavorite: true } },
            { $count: 'count' },
          ],
          archived: [
            { $match: { isTrashed: false, isArchived: true } },
            { $count: 'count' },
          ],
          trashed: [{ $match: { isTrashed: true } }, { $count: 'count' }],
          byCategory: [
            { $match: { isTrashed: false, isArchived: false } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
          ],
        },
      },
    ]);

    const extractCount = (facetArr) => (facetArr?.[0]?.count ? facetArr[0].count : 0);

    // Ensure every known category appears with at least 0 for consistent UI rendering
    const byCategory = Object.fromEntries(ALLOWED_CATEGORIES.map((cat) => [cat, 0]));
    (result?.byCategory || []).forEach(({ _id, count }) => {
      const key = byCategory[_id] !== undefined ? _id : 'Uncategorized';
      byCategory[key] += count;
    });

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          active: extractCount(result?.active),
          pinned: extractCount(result?.pinned),
          favorites: extractCount(result?.favorites),
          archived: extractCount(result?.archived),
          trashed: extractCount(result?.trashed),
        },
        byCategory,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/dashboard/recent
 * Returns the most recently updated active notes (default 5, max 20).
 */
const getRecentNotes = async (req, res, next) => {
  try {
    const limit = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 5));

    const notes = await Note.find({ isTrashed: false, isArchived: false })
      .sort({ updatedAt: -1 })
      .limit(limit)
      .select('title content category tags isPinned isFavorite createdAt updatedAt')
      .lean();

    return res.status(200).json({
      success: true,
      data: notes,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardStats,
  getRecentNotes,
};
