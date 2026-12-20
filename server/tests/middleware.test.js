const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  requireDBConnection,
  validateObjectId,
  notFound,
  errorHandler,
} = require('../middleware/errorMiddleware');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('errorMiddleware unit tests', () => {
  it('requireDBConnection returns 503 when MongoDB is disconnected', () => {
    const res = createMockRes();
    let nextCalled = false;
    requireDBConnection({}, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.success, false);
  });

  it('validateObjectId rejects malformed IDs with 400', () => {
    for (const badId of ['abc', '123456789012', '507f1f77bcf86cd79943901z']) {
      const res = createMockRes();
      let nextCalled = false;
      validateObjectId({ params: { id: badId } }, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false, `Expected ${badId} to be rejected`);
      assert.equal(res.statusCode, 400);
    }
  });

  it('validateObjectId passes a valid 24-hex ObjectId', () => {
    const res = createMockRes();
    let nextCalled = false;
    validateObjectId({ params: { id: '507f1f77bcf86cd799439011' } }, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  });

  it('notFound returns a JSON 404 response', () => {
    const res = createMockRes();
    notFound({ method: 'GET', originalUrl: '/api/missing' }, res);
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.success, false);
  });

  it('errorHandler translates Mongoose ValidationError to 400', () => {
    const res = createMockRes();
    const err = {
      name: 'ValidationError',
      errors: { title: { message: 'Title is required.' } },
    };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body.errors, ['Title is required.']);
  });

  it('errorHandler translates malformed JSON SyntaxError to 400', () => {
    const res = createMockRes();
    const err = new SyntaxError('Unexpected token');
    err.status = 400;
    err.body = '{bad';
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /JSON/i);
  });

  it('errorHandler translates oversized body to 413', () => {
    const res = createMockRes();
    errorHandler({ type: 'entity.too.large' }, {}, res, () => {});
    assert.equal(res.statusCode, 413);
  });

  it('errorHandler hides stack traces in production mode', () => {
    const prevEnv = process.env.NODE_ENV;
    const origConsoleError = console.error;
    process.env.NODE_ENV = 'production';
    console.error = () => {};
    try {
      const res = createMockRes();
      errorHandler(new Error('secret db detail'), {}, res, () => {});
      assert.equal(res.statusCode, 500);
      assert.equal(res.body.stack, undefined);
      assert.doesNotMatch(res.body.message, /secret db detail/i);
    } finally {
      process.env.NODE_ENV = prevEnv;
      console.error = origConsoleError;
    }
  });
});
