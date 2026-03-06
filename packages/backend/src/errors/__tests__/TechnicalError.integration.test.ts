import { TechnicalError } from '../../errors/TechnicalError';

describe('TechnicalError - Integration Tests', () => {
  describe('from()', () => {
    it('should create TechnicalError from an Error instance', () => {
      const original = new Error('original error');
      const err = TechnicalError.from(original);

      expect(err).toBeInstanceOf(TechnicalError);
      expect(err.message).toBe('original error');
      expect(err.originalError).toBe(original);
    });

    it('should create TechnicalError from a non-Error value (string)', () => {
      const err = TechnicalError.from('something went wrong');

      expect(err).toBeInstanceOf(TechnicalError);
      expect(err.message).toBe('something went wrong');
    });

    it('should create TechnicalError from a non-Error value (number)', () => {
      const err = TechnicalError.from(42);

      expect(err).toBeInstanceOf(TechnicalError);
      expect(err.message).toBe('42');
    });

    it('should create TechnicalError from null', () => {
      const err = TechnicalError.from(null);

      expect(err).toBeInstanceOf(TechnicalError);
      expect(err.message).toBe('null');
    });
  });
});
