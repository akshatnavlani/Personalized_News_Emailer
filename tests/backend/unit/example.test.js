describe('Example Unit Test Suite', () => {
  it('should pass basic test', () => {
    expect(1 + 1).toBe(2);
  });

  it('should handle string operations', () => {
    const result = 'Hello World';
    expect(result).toContain('World');
  });
});