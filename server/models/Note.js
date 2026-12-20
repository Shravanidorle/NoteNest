const mongoose = require('mongoose');

const ALLOWED_CATEGORIES = [
  'Personal',
  'Study',
  'Work',
  'Programming',
  'Projects',
  'Uncategorized',
];

const NOTE_LIMITS = {
  TITLE_MAX: 150,
  CONTENT_MAX: 50000,
  TAGS_MAX: 10,
  TAG_LENGTH_MAX: 30,
};

const noteSchema = new mongoose.Schema(
  {
    // Future multi-user support: add an indexed userId field referencing User here
    // userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    title: {
      type: String,
      required: [true, 'Title is required.'],
      trim: true,
      maxlength: [
        NOTE_LIMITS.TITLE_MAX,
        `Title cannot exceed ${NOTE_LIMITS.TITLE_MAX} characters.`,
      ],
    },
    content: {
      type: String,
      default: '',
      maxlength: [
        NOTE_LIMITS.CONTENT_MAX,
        `Content cannot exceed ${NOTE_LIMITS.CONTENT_MAX.toLocaleString()} characters.`,
      ],
    },
    category: {
      type: String,
      enum: {
        values: ALLOWED_CATEGORIES,
        message: '"{VALUE}" is not a valid category.',
      },
      default: 'Uncategorized',
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length <= NOTE_LIMITS.TAGS_MAX &&
          arr.every(
            (tag) => typeof tag === 'string' && tag.length > 0 && tag.length <= NOTE_LIMITS.TAG_LENGTH_MAX
          ),
        message: `You can add up to ${NOTE_LIMITS.TAGS_MAX} tags, each ${NOTE_LIMITS.TAG_LENGTH_MAX} characters or fewer.`,
      },
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    isTrashed: {
      type: Boolean,
      default: false,
    },
  },
  {
    // Automatically adds and updates createdAt and updatedAt fields
    timestamps: true,
    versionKey: false,
  }
);

// Compound index powers All Notes, Archive, Trash & Favourites listings
// with pinned notes first and newest updates at the top.
noteSchema.index({ isTrashed: 1, isArchived: 1, isPinned: -1, updatedAt: -1 });

// Speeds up category filtering and dashboard category aggregation
noteSchema.index({ isTrashed: 1, isArchived: 1, category: 1 });

// Multikey index speeds up tag filtering and distinct tag lookup
noteSchema.index({ tags: 1 });

const Note = mongoose.model('Note', noteSchema);

module.exports = {
  Note,
  ALLOWED_CATEGORIES,
  NOTE_LIMITS,
};
