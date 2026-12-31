---
permalink: /Blogs/
title: "Blogs"
excerpt: "Annual Reviews"
author_profile: true
comments: false
body_class: journal-post-page
redirect_from:
  - /blogs/
---

<div class="journal-blog-index" markdown="1">

*Here lie the words I choose to set free.*

## Annual Reviews

Since 2020, I have always written an annual review at the end of each year—a small ritual that keeps me moving forward.

{% for post in site.blogs reversed %}
  {% if post.path contains "20" %}
    {% include archive-single.html %}
  {% endif %}
{% endfor %}

</div>
