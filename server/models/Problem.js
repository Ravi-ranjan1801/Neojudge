const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema({
  title:         { type: String, required: true, trim: true, maxlength: 150 },
  slug:          { type: String, unique: true, lowercase: true },
  problemNumber: { type: Number, unique: true },
  description:   { type: String, required: true },
  difficulty:    { type: String, enum: ['easy','medium','hard','expert'], required: true },
  difficultyRating: { type: Number, min: 800, max: 3500, default: 1200 },
  tags:          [{ type: String, lowercase: true }],
  constraints:   String,
  inputFormat:   String,
  outputFormat:  String,
  examples: [{
    input: String, output: String, explanation: String
  }],
  testCases: [{
    input: { type: String, required: true },
    output: { type: String, required: false },
    explanation: String,
    isHidden: { type: Boolean, default: false }
  }],
  hints: [{
    level: { type: Number, enum: [1,2,3] },
    content: String
  }],
  editorial: {
    isPublished: { type: Boolean, default: false },
    publishAfter: Date,
    approaches: [{
      title: String, description: String,
      timeComplexity: String, spaceComplexity: String,
      code: { cpp: String, python: String, java: String, javascript: String }
    }],
    aiGenerated: { type: Boolean, default: false }
  },
  aiMetadata: {
    algorithmicPatterns: [String],
    conceptsRequired:    [String],
    commonMistakes:      [String]
  },
  timeLimit:   { type: Number, default: 1000 },
  memoryLimit: { type: Number, default: 256  },
  totalSubmissions:    { type: Number, default: 0 },
  acceptedSubmissions: { type: Number, default: 0 },
  author:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isPublished: { type: Boolean, default: false },
  isAIGenerated: { type: Boolean, default: false },
  source: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

problemSchema.pre('save', async function(next) {
  if (this.isNew) {
    this.slug = this.title.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,'-').slice(0,60);
    const last = await mongoose.model('Problem').findOne({},{},{sort:{problemNumber:-1}});
    this.problemNumber = last ? last.problemNumber + 1 : 1;
  }
  this.updatedAt = Date.now();
  next();
});

problemSchema.virtual('acceptanceRate').get(function() {
  if (!this.totalSubmissions) return 0;
  return Math.round((this.acceptedSubmissions / this.totalSubmissions) * 100);
});
problemSchema.set('toJSON', { virtuals: true });
problemSchema.index({ difficulty: 1, isPublished: 1 });
problemSchema.index({ tags: 1 });
problemSchema.index({ slug: 1 });

module.exports = mongoose.model('Problem', problemSchema);
