(function () {
  "use strict";

  var input = document.getElementById("talk-filter");
  var combobox = input ? input.closest(".talk-combobox") : null;
  var clearInputBtn = document.getElementById("talk-clear-input");
  var suggestionsEl = document.getElementById("talk-suggestions");
  var yearEl = document.getElementById("talk-year");
  var formatEl = document.getElementById("talk-format");
  var locationEl = document.getElementById("talk-location");
  var topicsEl = document.getElementById("talk-topics");
  var resetBtn = document.getElementById("talk-reset");
  var list = document.getElementById("talk-list");
  var countEl = document.getElementById("talk-count");
  var emptyEl = document.getElementById("talk-empty");

  if (
    !input ||
    !combobox ||
    !clearInputBtn ||
    !suggestionsEl ||
    !yearEl ||
    !formatEl ||
    !locationEl ||
    !topicsEl ||
    !resetBtn ||
    !list ||
    !countEl ||
    !emptyEl
  ) {
    return;
  }

  var TOPIC_DEFS = [
    { label: "Kubernetes", pattern: /\b(kubernetes|k8s|gke)\b/i },
    { label: "Kubeflow", pattern: /\bkubeflow\b/i },
    { label: "Expanso", pattern: /\bexpanso\b/i },
    { label: "MLOps", pattern: /\bmlops\b/i },
    { label: "AI & ML", pattern: /\b(ai|ml|machine learning|llm|genai|agents?|inference)\b/i },
    { label: "Compute over Data", pattern: /\b(compute over data|cod\^3|edge|distributed)\b/i },
    { label: "SAME Project", pattern: /\bsame project\b/i },
    { label: "KubeCon", pattern: /\bkubecon\b/i },
    { label: "PyData", pattern: /\bpydata\b/i }
  ];

  function parseSpeakers(coText) {
    if (!coText) return [];
    var trimmed = coText.replace(/^with\s+/i, "").trim();

    if (!trimmed) return [];

    return trimmed
      .split(/,\s+and\s+|\s+and\s+|,\s*/i)
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
  }

  function classifyFormat(loc) {
    if (loc === "Podcast") return "podcast";

    if (loc === "Virtual" || loc === "Online") return "virtual";

    return "in-person";
  }

  var records = Array.prototype.slice.call(list.children).map(function (el) {
    var timeEl = el.querySelector(".talk-date");
    var titleEl = el.querySelector(".talk-title");
    var withEl = el.querySelector(".talk-with");
    var locEl = el.querySelector(".talk-location");

    var date = timeEl ? timeEl.textContent.trim() : "";
    var year = date.slice(0, 4);
    var titleText = titleEl ? titleEl.textContent.trim() : "";
    var coText = withEl ? withEl.textContent.trim() : "";
    var speakers = parseSpeakers(coText);
    var location = locEl ? locEl.textContent.trim() : "";
    var format = classifyFormat(location);
    var searchText = [date, titleText, coText, location].join(" ").toLowerCase();

    return {
      el: el,
      date: date,
      year: year,
      titleEl: titleEl,
      titleText: titleText,
      coText: coText,
      speakers: speakers,
      location: location,
      format: format,
      searchText: searchText
    };
  });

  var total = records.length;
  var yearCounts = Object.create(null);
  var locationCounts = Object.create(null);
  var formatCounts = { "in-person": 0, virtual: 0, podcast: 0 };
  var speakerCounts = Object.create(null);

  records.forEach(function (rec) {
    if (rec.year) yearCounts[rec.year] = (yearCounts[rec.year] || 0) + 1;

    if (rec.location) locationCounts[rec.location] = (locationCounts[rec.location] || 0) + 1;
    formatCounts[rec.format] = (formatCounts[rec.format] || 0) + 1;
    rec.speakers.forEach(function (sp) {
      speakerCounts[sp] = (speakerCounts[sp] || 0) + 1;
    });
  });

  // Populate Year select (descending)
  Object.keys(yearCounts)
    .sort(function (a, b) {
      return b.localeCompare(a);
    })
    .forEach(function (yr) {
      var opt = document.createElement("option");
      opt.value = yr;
      opt.textContent = yr + " (" + yearCounts[yr] + ")";
      yearEl.appendChild(opt);
    });

  // Populate Format select counts
  Array.prototype.slice.call(formatEl.options).forEach(function (opt) {
    if (opt.value === "in-person") {
      opt.textContent = "In-person (" + formatCounts["in-person"] + ")";
    } else if (opt.value === "virtual") {
      opt.textContent = "Virtual / Online (" + formatCounts.virtual + ")";
    } else if (opt.value === "podcast") {
      opt.textContent = "Podcast (" + formatCounts.podcast + ")";
    }
  });

  // Populate Location select (alphabetical)
  Object.keys(locationCounts)
    .sort(function (a, b) {
      return a.localeCompare(b);
    })
    .forEach(function (loc) {
      var opt = document.createElement("option");
      opt.value = loc;
      opt.textContent = loc + " (" + locationCounts[loc] + ")";
      locationEl.appendChild(opt);
    });

  // Populate Topic quick-filter buttons & build topic lookup
  var activeTopic = "";
  var topicButtons = [];
  var topicsWithCounts = [];

  TOPIC_DEFS.forEach(function (def) {
    var count = 0;
    records.forEach(function (rec) {
      if (def.pattern.test(rec.titleText)) count++;
    });

    if (count === 0) return;

    topicsWithCounts.push({ label: def.label, pattern: def.pattern, count: count });

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "talk-topic";
    btn.setAttribute("aria-pressed", "false");
    btn.dataset.topic = def.label;

    var labelSpan = document.createElement("span");
    labelSpan.textContent = def.label;
    var countSpan = document.createElement("span");
    countSpan.className = "talk-topic-count";
    countSpan.textContent = String(count);

    btn.appendChild(labelSpan);
    btn.appendChild(countSpan);

    btn.addEventListener("click", function () {
      activeTopic = activeTopic === def.label ? "" : def.label;
      syncTopicButtons();
      applyFilters();
    });

    topicsEl.appendChild(btn);
    topicButtons.push(btn);
  });

  function syncTopicButtons() {
    topicButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.topic === activeTopic ? "true" : "false");
    });
  }

  function findTopicDef(label) {
    for (var i = 0; i < topicsWithCounts.length; i++) {
      if (topicsWithCounts[i].label === label) return topicsWithCounts[i];
    }

    return null;
  }

  // Build autocomplete suggestions index
  var suggestionsIndex = [];
  topicsWithCounts.forEach(function (t) {
    suggestionsIndex.push({
      type: "Topic",
      label: t.label,
      labelLower: t.label.toLowerCase(),
      count: t.count,
      meta: "Topic · " + t.count
    });
  });
  Object.keys(locationCounts).forEach(function (loc) {
    suggestionsIndex.push({
      type: "Location",
      label: loc,
      labelLower: loc.toLowerCase(),
      count: locationCounts[loc],
      meta: "Location · " + locationCounts[loc]
    });
  });
  Object.keys(speakerCounts).forEach(function (sp) {
    suggestionsIndex.push({
      type: "Speaker",
      label: sp,
      labelLower: sp.toLowerCase(),
      count: speakerCounts[sp],
      meta: "Speaker · " + speakerCounts[sp]
    });
  });
  Object.keys(yearCounts).forEach(function (yr) {
    suggestionsIndex.push({
      type: "Year",
      label: yr,
      labelLower: yr.toLowerCase(),
      count: yearCounts[yr],
      meta: "Year · " + yearCounts[yr]
    });
  });
  records.forEach(function (rec) {
    if (!rec.titleText) return;
    suggestionsIndex.push({
      type: "Talk",
      label: rec.titleText,
      labelLower: rec.titleText.toLowerCase(),
      count: 1,
      meta: "Talk · " + rec.year
    });
  });

  var currentSuggestions = [];
  var activeIndex = -1;

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function appendHighlightedText(container, text, terms) {
    container.textContent = "";

    if (!text) return;
    var cleanTerms = terms.filter(Boolean);

    if (!cleanTerms.length) {
      container.textContent = text;

      return;
    }

    var sorted = cleanTerms.slice().sort(function (a, b) {
      return b.length - a.length;
    });

    var pattern = new RegExp("(" + sorted.map(escapeRegex).join("|") + ")", "gi");
    var lastIdx = 0;
    var match;

    while ((match = pattern.exec(text)) !== null) {
      if (match.index > lastIdx) {
        container.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
      }

      var mark = document.createElement("mark");
      mark.className = "talk-hl";
      mark.textContent = match[0];
      container.appendChild(mark);
      lastIdx = pattern.lastIndex;

      if (match.index === pattern.lastIndex) pattern.lastIndex++;
    }

    if (lastIdx < text.length) {
      container.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
  }

  function scoreSuggestion(item, qLower) {
    if (item.type === "Talk" && qLower.length < 2) return -1;
    var idx = item.labelLower.indexOf(qLower);

    if (idx === -1) return -1;

    var matchRank = 1;

    if (idx === 0) {
      matchRank = 3;
    } else if (/[\s:\/\-,(]/.test(item.labelLower.charAt(idx - 1))) {
      matchRank = 2;
    }

    var typeBonus = item.type === "Talk" && qLower.length < 4 ? 0 : item.type === "Talk" ? 1 : 2;

    return matchRank * 10000 + typeBonus * 1000 + Math.min(item.count, 999);
  }

  function getSuggestions(rawQuery) {
    var trimmed = rawQuery.trim().toLowerCase();

    if (!trimmed) return [];

    var parts = trimmed.split(/\s+/).filter(Boolean);
    var queries = [trimmed];

    if (parts.length > 1) {
      queries.push(parts[parts.length - 1]);
    }

    for (var qi = 0; qi < queries.length; qi++) {
      var q = queries[qi];
      var scored = [];

      for (var i = 0; i < suggestionsIndex.length; i++) {
        var item = suggestionsIndex[i];
        var score = scoreSuggestion(item, q);

        if (score >= 0) {
          scored.push({ item: item, score: score, queryTerm: q });
        }
      }

      if (scored.length > 0) {
        scored.sort(function (a, b) {
          if (b.score !== a.score) return b.score - a.score;

          return a.item.label.localeCompare(b.item.label);
        });

        return scored.slice(0, 8);
      }
    }

    return [];
  }

  function closeDropdown() {
    suggestionsEl.hidden = true;
    suggestionsEl.textContent = "";
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    currentSuggestions = [];
    activeIndex = -1;
  }

  function setActiveOption(idx) {
    activeIndex = idx;
    var opts = suggestionsEl.children;

    for (var i = 0; i < opts.length; i++) {
      var selected = i === activeIndex;
      opts[i].setAttribute("aria-selected", selected ? "true" : "false");

      if (selected) {
        input.setAttribute("aria-activedescendant", opts[i].id);
      }
    }

    if (activeIndex < 0) {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function applySuggestion(entry) {
    var item = entry.item;

    if (item.type === "Year") {
      yearEl.value = item.label;

      if (input.value.trim().toLowerCase() === item.label.toLowerCase() || entry.queryTerm === item.label.toLowerCase()) {
        input.value = "";
      }
    } else if (item.type === "Location") {
      locationEl.value = item.label;
      input.value = "";
    } else if (item.type === "Topic") {
      activeTopic = item.label;
      syncTopicButtons();
      input.value = "";
    } else {
      input.value = item.label;
    }

    closeDropdown();
    applyFilters();
  }

  function renderDropdown() {
    var matches = getSuggestions(input.value);
    suggestionsEl.textContent = "";
    currentSuggestions = matches;
    activeIndex = -1;

    if (!matches.length) {
      suggestionsEl.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");

      return;
    }

    matches.forEach(function (entry, idx) {
      var li = document.createElement("li");
      li.id = "talk-opt-" + idx;
      li.className = "talk-suggestion";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");

      var labelSpan = document.createElement("span");
      labelSpan.className = "talk-suggestion-label";
      appendHighlightedText(labelSpan, entry.item.label, [entry.queryTerm]);

      var metaSpan = document.createElement("span");
      metaSpan.className = "talk-suggestion-meta";
      metaSpan.textContent = entry.item.meta;

      li.appendChild(labelSpan);
      li.appendChild(metaSpan);

      li.addEventListener("mousedown", function (e) {
        e.preventDefault();
        applySuggestion(entry);
      });

      suggestionsEl.appendChild(li);
    });

    suggestionsEl.hidden = false;
    input.setAttribute("aria-expanded", "true");
    input.removeAttribute("aria-activedescendant");
  }

  function syncUrl() {
    if (!window.history || !window.history.replaceState) return;
    var params = new URLSearchParams();
    var q = input.value.trim();

    if (q) params.set("q", q);

    if (yearEl.value) params.set("year", yearEl.value);

    if (formatEl.value) params.set("format", formatEl.value);

    if (locationEl.value) params.set("loc", locationEl.value);

    if (activeTopic) params.set("topic", activeTopic);

    var qs = params.toString();
    var nextUrl = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash;
    window.history.replaceState(null, "", nextUrl);
  }

  function applyFilters() {
    var rawQ = input.value.trim();
    var tokens = rawQ ? rawQ.toLowerCase().split(/\s+/).filter(Boolean) : [];
    var yearVal = yearEl.value;
    var formatVal = formatEl.value;
    var locationVal = locationEl.value;
    var topicDef = activeTopic ? findTopicDef(activeTopic) : null;

    var hasAnyFilter = Boolean(tokens.length || yearVal || formatVal || locationVal || topicDef);
    var visible = 0;

    records.forEach(function (rec) {
      var match = true;

      if (yearVal && rec.year !== yearVal) match = false;

      if (match && formatVal && rec.format !== formatVal) match = false;

      if (match && locationVal && rec.location !== locationVal) match = false;

      if (match && topicDef && !topicDef.pattern.test(rec.titleText)) match = false;

      if (match && tokens.length) {
        for (var ti = 0; ti < tokens.length; ti++) {
          if (rec.searchText.indexOf(tokens[ti]) === -1) {
            match = false;
            break;
          }
        }
      }

      rec.el.hidden = !match;

      if (match) visible++;

      if (rec.titleEl) {
        appendHighlightedText(rec.titleEl, rec.titleText, match ? tokens : []);
      }
    });

    countEl.textContent = hasAnyFilter ? visible + " of " + total + " talks" : total + " talks";
    emptyEl.hidden = visible !== 0;
    clearInputBtn.hidden = input.value.length === 0;
    resetBtn.hidden = !hasAnyFilter;

    syncUrl();
  }

  function hydrateFromUrl() {
    var params = new URLSearchParams(window.location.search);
    var q = params.get("q") || "";
    var yr = params.get("year") || "";
    var fmt = params.get("format") || "";
    var loc = params.get("loc") || "";
    var topic = params.get("topic") || "";

    if (q) input.value = q;

    if (yr && yearCounts[yr]) yearEl.value = yr;

    if (fmt && formatCounts[fmt] !== undefined) formatEl.value = fmt;

    if (loc && locationCounts[loc]) locationEl.value = loc;

    if (topic && findTopicDef(topic)) {
      activeTopic = topic;
      syncTopicButtons();
    }
  }

  input.addEventListener("input", function () {
    applyFilters();
    renderDropdown();
  });

  input.addEventListener("focus", function () {
    if (input.value.trim()) {
      renderDropdown();
    }
  });

  input.addEventListener("keydown", function (e) {
    var isOpen = !suggestionsEl.hidden && currentSuggestions.length > 0;

    if (e.key === "ArrowDown") {
      if (!isOpen && input.value.trim()) renderDropdown();

      if (!suggestionsEl.hidden && currentSuggestions.length > 0) {
        e.preventDefault();
        var next = activeIndex < 0 ? 0 : (activeIndex + 1) % currentSuggestions.length;
        setActiveOption(next);
      }
    } else if (e.key === "ArrowUp") {
      if (isOpen) {
        e.preventDefault();
        var prev = activeIndex <= 0 ? currentSuggestions.length - 1 : activeIndex - 1;
        setActiveOption(prev);
      }
    } else if (e.key === "Enter") {
      if (isOpen && activeIndex >= 0) {
        e.preventDefault();
        applySuggestion(currentSuggestions[activeIndex]);
      } else if (isOpen) {
        closeDropdown();
      }
    } else if (e.key === "Escape") {
      if (isOpen) {
        e.preventDefault();
        closeDropdown();
      } else if (input.value) {
        e.preventDefault();
        input.value = "";
        applyFilters();
      }
    }
  });

  input.addEventListener("blur", function () {
    window.setTimeout(function () {
      if (!combobox.contains(document.activeElement)) {
        closeDropdown();
      }
    }, 100);
  });

  document.addEventListener("click", function (e) {
    if (!combobox.contains(e.target)) {
      closeDropdown();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = document.activeElement ? document.activeElement.tagName : "";

    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (document.activeElement && document.activeElement.isContentEditable) return;
    e.preventDefault();
    input.focus();
  });

  clearInputBtn.addEventListener("click", function () {
    input.value = "";
    closeDropdown();
    applyFilters();
    input.focus();
  });

  yearEl.addEventListener("change", applyFilters);
  formatEl.addEventListener("change", applyFilters);
  locationEl.addEventListener("change", applyFilters);

  resetBtn.addEventListener("click", function () {
    input.value = "";
    yearEl.value = "";
    formatEl.value = "";
    locationEl.value = "";
    activeTopic = "";
    syncTopicButtons();
    closeDropdown();
    applyFilters();
  });

  hydrateFromUrl();
  applyFilters();
})();
