const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");

if (menuToggle && primaryNav) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    primaryNav.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (document.querySelector("dialog[open]")) return;
      closeMenu();
      menuToggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) closeMenu();
  });
}

const currentYear = document.querySelector("#current-year");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());

const bookingForm = document.querySelector("#booking-form");

if (bookingForm instanceof HTMLFormElement) {
  const confirmation = document.querySelector("#booking-confirmation");
  const errorSummary = document.querySelector("#form-errors");
  const reviewButton = document.querySelector("#review-request");
  const consent = document.querySelector("#whatsapp-consent");
  const whatsappLink = document.querySelector("#whatsapp-enquiry");
  const photoInput = document.querySelector("#vehicle-photos");
  const dateInput = document.querySelector("#preferred-date");
  const serviceSelect = document.querySelector("#requested-service");

  const localDate = new Date();
  const localToday = [
    localDate.getFullYear(),
    String(localDate.getMonth() + 1).padStart(2, "0"),
    String(localDate.getDate()).padStart(2, "0"),
  ].join("-");

  if (dateInput instanceof HTMLInputElement) dateInput.min = localToday;

  const serviceChoices = {
    "engine-diagnostics": "Engine diagnostics",
    "brake-repair": "Brake repair",
    "oil-filter-change": "Oil and filter change",
    "battery-service": "Battery testing or replacement",
    "starter-alternator": "Starter or alternator",
    "general-maintenance": "General maintenance",
    "pre-purchase-inspection": "Pre-purchase inspection",
  };
  const requestedService = new URLSearchParams(window.location.search).get("service");
  if (serviceSelect instanceof HTMLSelectElement && requestedService && serviceChoices[requestedService]) {
    serviceSelect.value = serviceChoices[requestedService];
  }

  const fields = [...bookingForm.querySelectorAll("input, select, textarea")]
    .filter((field) => field.id !== "vehicle-registration" && field.id !== "vehicle-photos");

  const setFieldError = (field, message) => {
    const error = document.querySelector(`#${field.id}-error`);
    field.setAttribute("aria-invalid", message ? "true" : "false");
    if (error) error.textContent = message;
  };

  const validateField = (field) => {
    let message = "";
    const phoneDigits = field.id === "customer-phone" ? field.value.replace(/\D/g, "") : "";
    if (!field.value.trim()) {
      message = "Please complete this field.";
    } else if (
      field.id === "customer-phone" &&
      (!/^\+?[\d\s().-]{7,30}$/.test(field.value.trim()) || phoneDigits.length < 7 || phoneDigits.length > 15)
    ) {
      message = "Enter a valid phone number with 7 to 15 digits.";
    } else if (field.id === "vehicle-year" && !/^\d{4}$/.test(field.value.trim())) {
      message = "Enter the 4-digit model year.";
    } else if (field.id === "customer-email" && field.validity.typeMismatch) {
      message = "Enter a valid email address.";
    } else if (field.id === "vehicle-problem" && field.value.trim().length < 10) {
      message = "Please add a little more detail (at least 10 characters).";
    } else if (field.id === "preferred-date" && field.value < localToday) {
      message = "Choose today or a future date.";
    }

    setFieldError(field, message);
    return message;
  };

  const updateWhatsAppLink = () => {
    if (!(consent instanceof HTMLInputElement) || !(whatsappLink instanceof HTMLAnchorElement)) return;

    if (!consent.checked || bookingForm.dataset.reviewed !== "true") {
      whatsappLink.href = "https://wa.me/17824466337";
      whatsappLink.setAttribute("aria-disabled", "true");
      whatsappLink.tabIndex = -1;
      whatsappLink.classList.add("is-disabled");
      return;
    }

    const value = (name) => bookingForm.elements.namedItem(name)?.value.trim() || "Not provided";
    const selectedPhotos = photoInput instanceof HTMLInputElement ? photoInput.files?.length || 0 : 0;
    const message = [
      "Hi Baaz On Wheels, I have a mobile mechanic service enquiry. This is a preferred appointment request, not a confirmed booking.",
      "",
      `Name: ${value("customerName")}`,
      `Phone: ${value("customerPhone")}`,
      `Email: ${value("customerEmail")}`,
      `Service address: ${value("serviceAddress")}`,
      `Vehicle: ${value("vehicleYear")} ${value("vehicleMake")} ${value("vehicleModel")}`,
      `Registration: ${value("vehicleRegistration")}`,
      `Requested service: ${value("requestedService")}`,
      `Problem/details: ${value("vehicleProblem")}`,
      `Preferred date: ${value("preferredDate")}`,
      `Preferred time: ${value("preferredTime")}`,
      selectedPhotos ? `Photos: ${selectedPhotos} selected; I will attach them separately.` : "Photos: none attached.",
    ].join("\n");
    const whatsappUrl = new URL("https://wa.me/17824466337");
    whatsappUrl.searchParams.set("text", message);
    whatsappLink.href = whatsappUrl.toString();
    whatsappLink.removeAttribute("aria-disabled");
    whatsappLink.removeAttribute("tabindex");
    whatsappLink.classList.remove("is-disabled");
  };

  whatsappLink?.addEventListener("click", (event) => {
    if (whatsappLink.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      consent?.focus();
    }
  });

  consent?.addEventListener("change", updateWhatsAppLink);

  bookingForm.addEventListener("input", (event) => {
    if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement)) return;
    setFieldError(event.target, "");
    bookingForm.dataset.reviewed = "false";
    if (reviewButton instanceof HTMLButtonElement) {
      reviewButton.disabled = false;
      reviewButton.innerHTML = 'Review enquiry details <span aria-hidden="true">&#8594;</span>';
    }
    if (confirmation) confirmation.hidden = true;
    if (errorSummary) errorSummary.hidden = true;
    updateWhatsAppLink();
  });

  bookingForm.addEventListener("change", (event) => {
    if (event.target === photoInput && photoInput instanceof HTMLInputElement) {
      const selectedFiles = [...(photoInput.files || [])];
      let photoError = "";
      if (selectedFiles.length > 5) photoError = "Choose no more than 5 photos.";
      else if (selectedFiles.some((file) => !file.type.startsWith("image/"))) photoError = "Choose image files only.";
      else if (selectedFiles.some((file) => file.size > 8 * 1024 * 1024)) photoError = "Each photo must be 8 MB or smaller.";
      setFieldError(photoInput, photoError);
    }
  });

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (bookingForm.dataset.reviewed === "true") return;

    const invalidFields = fields.filter((field) => validateField(field));
    if (photoInput instanceof HTMLInputElement) {
      const selectedFiles = [...(photoInput.files || [])];
      let photoError = "";
      if (selectedFiles.length > 5) photoError = "Choose no more than 5 photos.";
      else if (selectedFiles.some((file) => !file.type.startsWith("image/"))) photoError = "Choose image files only.";
      else if (selectedFiles.some((file) => file.size > 8 * 1024 * 1024)) photoError = "Each photo must be 8 MB or smaller.";
      setFieldError(photoInput, photoError);
      if (photoError) invalidFields.push(photoInput);
    }

    if (invalidFields.length) {
      if (errorSummary) {
        errorSummary.textContent = `Please correct ${invalidFields.length} highlighted field${invalidFields.length === 1 ? "" : "s"} before reviewing your enquiry.`;
        errorSummary.hidden = false;
        errorSummary.focus();
      }
      invalidFields[0].focus();
      return;
    }

    bookingForm.dataset.reviewed = "true";
    if (reviewButton instanceof HTMLButtonElement) {
      reviewButton.disabled = true;
      reviewButton.textContent = "Details reviewed";
    }
    if (confirmation) {
      confirmation.hidden = false;
      confirmation.focus();
    }
    updateWhatsAppLink();
  });
}
