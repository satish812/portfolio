# Satish Varma, portfolio

Live: https://portfolio-five-liard-32.vercel.app/

A hand-drawn portfolio where a small ink man acts out each project. Plain HTML, CSS and JavaScript, with no libraries and no build step.

- `index.html` is the home page, and `work/` holds one page per project.
- `main.js` draws every scene on canvas. Most scenes follow the scroll, and drawing stops when nothing moves.
- The portrait is thousands of dots, each pulled back to its place like a spring.
- It works on phones, with a keyboard, and for people who turn animations off.

Run it locally:

```bash
python -m http.server 5180
```
