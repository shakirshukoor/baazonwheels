(() => {
  const showcase = window.WORK_SHOWCASE;
  if (!showcase) throw new Error("Work showcase data is not available.");

  const categoryName = (category) => showcase.categories[category] || "Work";
  const makeElement = (tagName, className, text) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  const makePhotoButton = (item) => {
    const button = makeElement("button", "work-card-photo");
    button.type = "button";
    button.dataset.openImage = "";
    button.dataset.imageSrc = item.image;
    button.dataset.imageAlt = item.alt;
    button.dataset.imageCaption = item.title;
    button.setAttribute("aria-label", `View photo: ${item.title}`);

    const image = makeElement("img");
    image.src = item.image;
    image.alt = item.alt;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      image.hidden = true;
      const fallback = makeElement("span", "work-card-media-fallback");
      fallback.append(
        makeElement("strong", "", "Photo unavailable"),
        makeElement("small", "", "Publish the supplied photo to replace this placeholder.")
      );
      button.append(fallback);
    }, { once: true });
    button.append(image);
    return button;
  };

  const makeProjectCard = (project) => {
    const card = makeElement("article", "work-card");
    card.dataset.showcaseProject = "";
    card.dataset.category = project.category;
    card.dataset.title = project.title;
    card.append(makePhotoButton(project));

    const details = makeElement("div", "work-card-details");
    details.append(makeElement("p", "work-card-category", categoryName(project.category)));
    details.append(makeElement("h3", "", project.title));
    details.append(makeElement("p", "work-card-description", project.description));
    card.append(details);
    return card;
  };

  document.querySelectorAll("[data-featured-projects]").forEach((container) => {
    showcase.projects.slice(0, 4).forEach((project) => container.append(makeProjectCard(project)));
  });

  const videoEmbedUrl = (rawUrl) => {
    let url;
    try {
      url = new URL(rawUrl);
    } catch {
      throw new Error(`Invalid video URL in showcase data: ${rawUrl}`);
    }
    if (url.protocol !== "https:") throw new Error(`Video URL must use HTTPS: ${rawUrl}`);

    const host = url.hostname.toLowerCase();
    let videoId = "";
    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] || "";
      if (!/^[\w-]{11}$/.test(videoId)) throw new Error(`Invalid YouTube video URL: ${rawUrl}`);
      return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=0&rel=0`;
    }

    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
      const pathParts = url.pathname.split("/").filter(Boolean);
      videoId = url.searchParams.get("v") || (["embed", "shorts"].includes(pathParts[0]) ? pathParts[1] : "");
      if (!/^[\w-]{11}$/.test(videoId || "")) throw new Error(`Invalid YouTube video URL: ${rawUrl}`);
      return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=0&rel=0`;
    }

    if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
      const pathParts = url.pathname.split("/").filter(Boolean);
      videoId = host === "player.vimeo.com" && pathParts[0] === "video" ? pathParts[1] : pathParts[pathParts.length - 1];
      if (!/^\d+$/.test(videoId || "")) throw new Error(`Invalid Vimeo video URL: ${rawUrl}`);
      return `https://player.vimeo.com/video/${videoId}?autoplay=0`;
    }

    throw new Error(`Unsupported video host in showcase data: ${host}`);
  };

  const makeVideoCard = (video) => {
    const card = makeElement("article", "work-card video-card");
    card.dataset.showcaseProject = "";
    card.dataset.category = video.category;
    card.dataset.title = video.title;

    const button = makeElement("button", "work-card-photo video-card-button");
    button.type = "button";
    button.dataset.openVideo = "";
    button.dataset.videoUrl = video.url;
    button.dataset.videoTitle = video.title;
    button.setAttribute("aria-label", `Play video: ${video.title}`);

    const image = makeElement("img");
    image.src = video.thumbnail;
    image.alt = video.thumbnailAlt;
    image.loading = "lazy";
    image.decoding = "async";
    button.append(image);
    button.append(makeElement("span", "video-play-icon", "Play"));
    card.append(button);

    const details = makeElement("div", "work-card-details");
    details.append(makeElement("p", "work-card-category", categoryName(video.category)));
    details.append(makeElement("h3", "", video.title));
    details.append(makeElement("p", "work-card-description", video.description));
    card.append(details);
    return card;
  };

  const gallery = document.querySelector("[data-gallery-grid]");
  const galleryEmpty = document.querySelector("[data-gallery-empty]");
  const galleryCount = document.querySelector("[data-gallery-count]");
  if (gallery) {
    [...showcase.projects.map((project) => ({ kind: "photo", item: project })), ...showcase.videos.map((video) => ({ kind: "video", item: video }))]
      .forEach(({ kind, item }) => gallery.append(kind === "video" ? makeVideoCard(item) : makeProjectCard(item)));

    const cards = [...gallery.querySelectorAll("[data-showcase-project]")];
    const updateGallery = (category) => {
      let visibleCount = 0;
      cards.forEach((card) => {
        const isVisible = category === "all" || card.dataset.category === category;
        card.hidden = !isVisible;
        if (isVisible) visibleCount += 1;
      });
      if (galleryEmpty) galleryEmpty.hidden = visibleCount > 0;
      if (galleryCount) galleryCount.textContent = `${visibleCount} ${visibleCount === 1 ? "item" : "items"}`;
    };

    document.querySelectorAll("[data-category-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-category-filter]").forEach((filter) => {
          filter.setAttribute("aria-pressed", String(filter === button));
        });
        updateGallery(button.dataset.categoryFilter);
      });
    });
    updateGallery("all");
  }

  const comparisonGrid = document.querySelector("[data-comparison-grid]");
  const comparisonEmpty = document.querySelector("[data-comparison-empty]");
  if (comparisonGrid) {
    showcase.beforeAfter.forEach((comparison) => {
      const card = makeElement("article", "comparison-card");
      const heading = makeElement("h3", "", comparison.title);
      const photos = makeElement("div", "comparison-photos");
      [comparison.before, comparison.after].forEach((photo, index) => {
        const side = makeElement("div", "comparison-side");
        const label = index === 0 ? "Before" : "After";
        const imageButton = makeElement("button", "work-card-photo");
        imageButton.type = "button";
        imageButton.dataset.openImage = "";
        imageButton.dataset.imageSrc = photo.image;
        imageButton.dataset.imageAlt = photo.alt;
        imageButton.dataset.imageCaption = `${comparison.title} — ${label}`;
        imageButton.setAttribute("aria-label", `View ${label.toLowerCase()} photo: ${comparison.title}`);
        const image = makeElement("img");
        image.src = photo.image;
        image.alt = photo.alt;
        image.loading = "lazy";
        image.decoding = "async";
        imageButton.append(image);
        side.append(imageButton, makeElement("span", "comparison-label", label));
        photos.append(side);
      });
      card.append(heading, photos);

      const interactive = makeElement("details", "comparison-slider");
      interactive.append(makeElement("summary", "", "Try the image comparison slider"));
      const stage = makeElement("div", "comparison-slider-stage");
      const afterImage = makeElement("img");
      afterImage.src = comparison.after.image;
      afterImage.alt = comparison.after.alt;
      afterImage.loading = "lazy";
      afterImage.decoding = "async";
      const beforeImage = makeElement("img", "comparison-slider-before");
      beforeImage.src = comparison.before.image;
      beforeImage.alt = "";
      beforeImage.setAttribute("aria-hidden", "true");
      beforeImage.loading = "lazy";
      beforeImage.decoding = "async";
      const slider = makeElement("input", "comparison-slider-control");
      slider.type = "range";
      slider.min = "0";
      slider.max = "100";
      slider.value = "50";
      slider.setAttribute("aria-label", `Compare before and after: ${comparison.title}`);
      const updateSlider = () => {
        beforeImage.style.clipPath = `inset(0 ${100 - Number(slider.value)}% 0 0)`;
      };
      slider.addEventListener("input", updateSlider);
      updateSlider();
      stage.append(afterImage, beforeImage);
      interactive.append(stage, slider);
      card.append(interactive);
      comparisonGrid.append(card);
    });
    if (comparisonEmpty) comparisonEmpty.hidden = showcase.beforeAfter.length > 0;
  }

  const videoGrid = document.querySelector("[data-video-grid]");
  const videoEmpty = document.querySelector("[data-video-empty]");
  if (videoGrid) {
    showcase.videos.forEach((video) => videoGrid.append(makeVideoCard(video)));
    if (videoEmpty) videoEmpty.hidden = showcase.videos.length > 0;
  }

  const imageDialog = document.querySelector("[data-image-dialog]");
  const lightboxImage = imageDialog?.querySelector("[data-lightbox-image]");
  const lightboxCaption = imageDialog?.querySelector("[data-lightbox-caption]");
  const videoDialog = document.querySelector("[data-video-dialog]");
  const videoFrame = videoDialog?.querySelector("[data-video-frame]");

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const openDialog = [videoDialog, imageDialog].find((dialog) => dialog?.open);
    if (openDialog) {
      event.preventDefault();
      openDialog.close();
    }
  });

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const imageButton = event.target.closest("[data-open-image]");
    if (imageButton && imageDialog && lightboxImage && lightboxCaption) {
      lightboxImage.src = imageButton.dataset.imageSrc;
      lightboxImage.alt = imageButton.dataset.imageAlt || "";
      lightboxCaption.textContent = imageButton.dataset.imageCaption || "";
      imageDialog.showModal();
      return;
    }

    const videoButton = event.target.closest("[data-open-video]");
    if (videoButton && videoDialog && videoFrame) {
      const frame = makeElement("iframe");
      frame.src = videoEmbedUrl(videoButton.dataset.videoUrl);
      frame.title = videoButton.dataset.videoTitle || "Baaz On Wheels video";
      frame.loading = "lazy";
      frame.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allowFullscreen = true;
      videoFrame.replaceChildren(frame);
      videoDialog.showModal();
      return;
    }

    const closeButton = event.target.closest("[data-close-dialog]");
    if (closeButton) closeButton.closest("dialog")?.close();
  });

  [imageDialog, videoDialog].forEach((dialog) => {
    dialog?.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });
  videoDialog?.addEventListener("close", () => videoFrame?.replaceChildren());
})();
