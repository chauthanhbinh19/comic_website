const { sanitizeHtml, countWords } = require('../../src/utils/sanitize');

describe('html sanitizer', () => {
  it('removes scripts, iframes and event handlers', () => {
    const out = sanitizeHtml('<p onclick="x()">Hi<script>alert(1)</script></p><iframe src="//e.com"></iframe>');
    expect(out).toBe('<p>Hi</p>');
  });
  it('blocks javascript: urls but keeps https links', () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<a href="https://ok.com/a?b=1&c=2">x</a>')).toContain('href="https://ok.com/a?b=1&amp;c=2"');
  });
  it('drops unknown tags but keeps their text', () => expect(sanitizeHtml('<custom>text</custom>')).toBe('text'));
  it('keeps safe images only', () => {
    expect(sanitizeHtml('<img src="data:text/html;base64,AA" onerror="x">')).toBe('<img />');
    expect(sanitizeHtml('<img src="https://cdn.x/a.png" alt="a">')).toContain('src="https://cdn.x/a.png"');
  });
  it('counts words ignoring markup', () => expect(countWords('<p>một hai <b>ba</b></p>')).toBe(3));
});
