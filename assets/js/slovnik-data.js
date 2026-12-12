---
---
window.SLOVNIK = {
  terms: [{% for t in site.data.slovnik.terms %}{"title": {{ t.title | jsonify }}, "desc": {{ t.desc | jsonify }}, "id": {{ t.title | slugify: 'latin' | jsonify }}}{% unless forloop.last %},{% endunless %}{% endfor %}],
  fallacies: [{% for t in site.data.slovnik.fallacies %}{"title": {{ t.title | jsonify }}, "desc": {{ t.desc | jsonify }}, "id": {{ t.title | slugify: 'latin' | jsonify }}}{% unless forloop.last %},{% endunless %}{% endfor %}]
};
