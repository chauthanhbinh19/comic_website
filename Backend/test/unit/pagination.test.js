const { parsePagination, parseSort, likeEscape } = require('../../src/utils/pagination');
describe('pagination helpers', () => {
  it('clamps page and limit', () => {
    expect(parsePagination({ page: '0', limit: '9999' })).toEqual({ page: 1, limit: 100, offset: 0 });
    expect(parsePagination({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, offset: 20 });
  });
  it('only sorts by whitelisted fields', () => {
    expect(parseSort('-created_at,evil;drop', ['created_at'])).toEqual([['created_at', 'DESC']]);
    expect(parseSort(undefined, ['id'])).toEqual([['id', 'DESC']]);
  });
  it('escapes LIKE wildcards', () => expect(likeEscape('50%_off')).toBe('50\\%\\_off'));
});
