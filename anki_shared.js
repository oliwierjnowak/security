(function () {
  const config = window.deckConfig;

  if (!config || !Array.isArray(config.cards)) {
    throw new Error("deckConfig with cards is required.");
  }

  const cards = config.cards;
  const state = {
    order: cards.map((_, index) => index),
    currentPosition: 0,
    showAnswer: false,
    shuffleActive: false,
    view: "study"
  };

  const root = {
    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    eyebrow: document.getElementById("eyebrow"),
    totalCardsTop: document.getElementById("totalCardsTop"),
    currentCardTop: document.getElementById("currentCardTop"),
    topicCountTop: document.getElementById("topicCountTop"),
    progressChip: document.getElementById("progressChip"),
    topicChip: document.getElementById("topicChip"),
    referenceChip: document.getElementById("referenceChip"),
    flashcard: document.getElementById("flashcard"),
    cardQuestion: document.getElementById("cardQuestion"),
    cardAnswer: document.getElementById("cardAnswer"),
    frontCardId: document.getElementById("frontCardId"),
    backCardId: document.getElementById("backCardId"),
    backReference: document.getElementById("backReference"),
    referenceTitle: document.getElementById("referenceTitle"),
    referenceText: document.getElementById("referenceText"),
    slideFrame: document.querySelector(".slide-frame"),
    slideImage: document.getElementById("slideImage"),
    lightbox: document.getElementById("lightbox"),
    lightboxImage: document.getElementById("lightboxImage"),
    lightboxTitle: document.getElementById("lightboxTitle"),
    closeLightboxBtn: document.getElementById("closeLightboxBtn"),
    zoomSlideBtn: document.getElementById("zoomSlideBtn"),
    openSlideBtn: document.getElementById("openSlideBtn"),
    openPdfBtn: document.getElementById("openPdfBtn"),
    flipBtn: document.getElementById("flipBtn"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    shuffleBtn: document.getElementById("shuffleBtn"),
    studySection: document.getElementById("studySection"),
    overviewSection: document.getElementById("overviewSection"),
    studyViewBtn: document.getElementById("studyViewBtn"),
    overviewViewBtn: document.getElementById("overviewViewBtn"),
    overviewStats: document.getElementById("overviewStats"),
    overviewList: document.getElementById("overviewList"),
    searchInput: document.getElementById("searchInput")
  };

  function getCurrentCard() {
    return cards[state.order[state.currentPosition]];
  }

  function pdfUrl(page) {
    return `${config.pdfFile}#page=${page}&view=FitH`;
  }

  function slideImageUrl(page) {
    return `${config.slidePrefix}/slide-${String(page).padStart(2, "0")}.jpg`;
  }

  function shuffleIndices(indices) {
    const shuffled = [...indices];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function renderStaticMeta() {
    document.title = config.pageTitle;
    root.pageTitle.textContent = config.pageTitle;
    root.pageSubtitle.innerHTML = config.pageSubtitle;
    root.eyebrow.textContent = config.eyebrow;
    root.totalCardsTop.textContent = String(cards.length);
    root.topicCountTop.textContent = String(new Set(cards.map((card) => card.topic)).size);
  }

  function renderCard() {
    const card = getCurrentCard();
    const currentSlideUrl = slideImageUrl(card.previewPage);
    root.cardQuestion.textContent = card.question;
    root.cardAnswer.innerHTML = card.answer.map((line) => `<li>${line}</li>`).join("");
    root.progressChip.textContent = `Card ${state.currentPosition + 1} / ${cards.length}`;
    root.topicChip.textContent = card.topic;
    root.referenceChip.textContent = card.ref;
    root.frontCardId.textContent = `Card #${card.id}`;
    root.backCardId.textContent = `Card #${card.id}`;
    root.backReference.textContent = `Reference: ${card.ref}`;
    root.referenceTitle.textContent = `Card #${card.id}: ${card.topic}`;
    root.referenceText.textContent = `${card.ref} | JPG preview slide ${card.previewPage}`;
    root.currentCardTop.textContent = `${state.currentPosition + 1} / ${cards.length}`;
    root.slideImage.src = currentSlideUrl;
    root.slideImage.alt = `Lecture slide ${card.previewPage} for card ${card.id}`;
    root.openSlideBtn.href = currentSlideUrl;
    root.lightboxImage.src = currentSlideUrl;
    root.lightboxImage.alt = `Expanded lecture slide ${card.previewPage} for card ${card.id}`;
    root.lightboxTitle.textContent = `Slide ${card.previewPage} | Card #${card.id}`;
    root.openPdfBtn.href = pdfUrl(card.previewPage);
    root.flashcard.classList.toggle("is-flipped", state.showAnswer);
    root.flipBtn.textContent = state.showAnswer ? "Hide answer" : "Show answer";
    root.prevBtn.disabled = state.currentPosition === 0;
    root.nextBtn.disabled = state.currentPosition === cards.length - 1;
  }

  function goToPosition(position) {
    const nextPosition = Math.max(0, Math.min(position, cards.length - 1));
    state.currentPosition = nextPosition;
    state.showAnswer = false;
    renderCard();
  }

  function flipCard() {
    state.showAnswer = !state.showAnswer;
    renderCard();
  }

  function toggleShuffle() {
    const currentCardIndex = state.order[state.currentPosition];
    if (state.shuffleActive) {
      state.order = cards.map((_, index) => index);
      state.shuffleActive = false;
      root.shuffleBtn.textContent = "Shuffle deck";
    } else {
      state.order = shuffleIndices(cards.map((_, index) => index));
      state.shuffleActive = true;
      root.shuffleBtn.textContent = "Original order";
    }
    state.currentPosition = state.order.indexOf(currentCardIndex);
    state.showAnswer = false;
    renderCard();
  }

  function setView(viewName) {
    state.view = viewName;
    const isStudy = viewName === "study";
    root.studySection.classList.toggle("hidden", !isStudy);
    root.overviewSection.classList.toggle("hidden", isStudy);
    root.studyViewBtn.className = isStudy ? "button-active" : "button-secondary";
    root.overviewViewBtn.className = isStudy ? "button-secondary" : "button-active";
    if (!isStudy) {
      root.searchInput.focus();
    }
  }

  function filterCards(query) {
    const normalised = query.trim().toLowerCase();
    if (!normalised) {
      return cards;
    }

    return cards.filter((card) => {
      const haystack = [card.topic, card.question, card.ref, ...card.answer].join(" ").toLowerCase();
      return haystack.includes(normalised);
    });
  }

  function renderOverview() {
    const filteredCards = filterCards(root.searchInput.value);
    const totalTopics = new Set(filteredCards.map((card) => card.topic)).size;

    root.overviewStats.innerHTML = [
      `<span class="mini-chip">${filteredCards.length} matching card${filteredCards.length === 1 ? "" : "s"}</span>`,
      `<span class="mini-chip">${cards.length} total cards</span>`,
      `<span class="mini-chip">${totalTopics} topic group${totalTopics === 1 ? "" : "s"}</span>`
    ].join("");

    if (!filteredCards.length) {
      root.overviewList.innerHTML = '<p class="empty-state">No cards match your search.</p>';
      return;
    }

    root.overviewList.innerHTML = filteredCards.map((card) => `
      <article class="overview-card">
        <div class="overview-top">
          <span class="mini-chip">#${card.id}</span>
          <span class="mini-chip">${card.topic}</span>
          <span class="mini-chip">${card.ref}</span>
        </div>
        <h3>${card.question}</h3>
        <ul>${card.answer.map((line) => `<li>${line}</li>`).join("")}</ul>
        <div>
          <button class="button-secondary" type="button" data-open-card="${card.id}">Open this card</button>
        </div>
      </article>
    `).join("");
  }

  function openCardById(cardId) {
    const cardIndex = cards.findIndex((card) => card.id === cardId);
    if (cardIndex === -1) {
      return;
    }
    const positionInCurrentOrder = state.order.indexOf(cardIndex);
    state.currentPosition = positionInCurrentOrder === -1 ? cardIndex : positionInCurrentOrder;
    state.showAnswer = false;
    setView("study");
    renderCard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openLightbox() {
    root.lightbox.classList.remove("hidden");
  }

  function closeLightbox() {
    root.lightbox.classList.add("hidden");
  }

  root.flashcard.addEventListener("click", flipCard);
  root.flipBtn.addEventListener("click", flipCard);
  root.prevBtn.addEventListener("click", () => goToPosition(state.currentPosition - 1));
  root.nextBtn.addEventListener("click", () => goToPosition(state.currentPosition + 1));
  root.shuffleBtn.addEventListener("click", toggleShuffle);
  root.studyViewBtn.addEventListener("click", () => setView("study"));
  root.overviewViewBtn.addEventListener("click", () => {
    setView("overview");
    renderOverview();
  });
  root.searchInput.addEventListener("input", renderOverview);
  root.slideFrame.addEventListener("click", openLightbox);
  root.zoomSlideBtn.addEventListener("click", openLightbox);
  root.closeLightboxBtn.addEventListener("click", closeLightbox);
  root.lightbox.addEventListener("click", (event) => {
    if (event.target === root.lightbox) {
      closeLightbox();
    }
  });
  root.overviewList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-card]");
    if (!button) {
      return;
    }
    openCardById(Number(button.dataset.openCard));
  });

  document.addEventListener("keydown", (event) => {
    if (event.target.matches("input, textarea")) {
      return;
    }

    if (event.code === "Space") {
      event.preventDefault();
      flipCard();
    } else if (event.key === "Escape") {
      closeLightbox();
    } else if (event.key === "ArrowRight" && state.view === "study") {
      goToPosition(state.currentPosition + 1);
    } else if (event.key === "ArrowLeft" && state.view === "study") {
      goToPosition(state.currentPosition - 1);
    } else if (event.key.toLowerCase() === "o") {
      setView("overview");
      renderOverview();
    }
  });

  renderStaticMeta();
  renderCard();
  renderOverview();
})();
