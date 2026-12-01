const bookingForm = document.querySelector("#booking-form");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const siteHeader = document.querySelector(".site-header");

// ---- Conversion tracking ----------------------------------------------
// GA4 events. Do NOT rename the first three: GA4 key events and Google Ads
// conversion imports match them by name.
//   call_click          - tap on any tel: link            (key event)
//   whatsapp_click      - tap on any wa.me link           (key event)
//   booking_submit      - booking form accepted (success only)
//   email_click         - tap on a mailto: link
//   phone_copy          - visitor copies the phone number instead of tapping it
//   booking_cta_click   - click on a "book online" link (#booking / book page)
//   booking_form_start  - first interaction with the booking form
//   booking_error       - booking form submission failed
// Shared parameters (register as event-scoped custom dimensions in GA4):
//   link_placement  - header | hero | sticky_bar | footer | <section id/class>
//   link_text       - visible button text (max 40 chars)
//   trip_type       - airport | local (booking events only)
//   lead_time       - how far ahead the trip was booked (booking_submit only)
// Never send names, phone numbers or addresses as parameters.
// Google Ads: once the Ads account has conversion actions, set ADS_ID and the
// labels below; the same events will then also fire as Ads conversions.
const ADS_ID = ""; // e.g. "AW-123456789"
const ADS_LABELS = {
  call_click: "",
  whatsapp_click: "",
  booking_submit: ""
};

if (ADS_ID && typeof window.gtag === "function") {
  window.gtag("config", ADS_ID);
}

const trackEvent = (name, params = {}) => {
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, { page_path: window.location.pathname, ...params });
  const label = ADS_LABELS[name];
  if (ADS_ID && label) {
    window.gtag("event", "conversion", { send_to: `${ADS_ID}/${label}` });
  }
};

const placementOf = (el) => {
  if (el.closest(".mobile-sticky-cta")) return "sticky_bar";
  if (el.closest(".site-header")) return "header";
  if (el.closest(".site-footer")) return "footer";
  if (el.closest(".hero")) return "hero";
  const section = el.closest("section");
  if (section) return section.id || section.classList[section.classList.length - 1] || "section";
  return "body";
};

const linkText = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link) return;
  const href = link.getAttribute("href");
  const params = { link_placement: placementOf(link), link_text: linkText(link) };
  if (href.startsWith("tel:")) {
    trackEvent("call_click", params);
  } else if (href.includes("wa.me/")) {
    trackEvent("whatsapp_click", params);
  } else if (href.startsWith("mailto:")) {
    trackEvent("email_click", params);
  } else if (href === "#booking" || href.includes("book-taxi-perth.html")) {
    trackEvent("booking_cta_click", params);
  }
});

// Visitors on desktop often copy the number rather than tap it.
document.addEventListener("copy", () => {
  const selection = window.getSelection();
  const digits = String(selection || "").replace(/\D/g, "");
  if (digits.includes("494919707")) {
    const node = selection.anchorNode;
    const el = node && node.nodeType === 1 ? node : node?.parentElement;
    trackEvent("phone_copy", { link_placement: placementOf(el || document.body) });
  }
});

const tripTypeOf = (form) => {
  const text = `${form.querySelector('[name="pickup"]')?.value || ""} ${form.querySelector('[name="dropoff"]')?.value || ""}`;
  return /airport|terminal|\bT[1-4]\b/i.test(text) ? "airport" : "local";
};

const leadTimeOf = (form) => {
  const date = form.querySelector('[name="date"]')?.value;
  const time = form.querySelector('[name="time"]')?.value || "00:00";
  if (!date) return "unknown";
  const hours = (new Date(`${date}T${time}`) - new Date()) / 36e5;
  if (Number.isNaN(hours)) return "unknown";
  if (hours < 1) return "under_1h";
  if (hours < 6) return "1_6h";
  if (hours < 24) return "6_24h";
  if (hours < 72) return "1_3d";
  return "3d_plus";
};

const padTime = (value) => String(value).padStart(2, "0");

const setDefaultBookingDateTime = () => {
  if (!bookingForm) return;

  const dateInput = bookingForm.querySelector('input[name="date"]');
  const timeInput = bookingForm.querySelector('input[name="time"]');

  if (!dateInput || !timeInput) return;

  const now = new Date();
  const inThirty = new Date(now.getTime() + 30 * 60 * 1000);

  const year = inThirty.getFullYear();
  const month = padTime(inThirty.getMonth() + 1);
  const day = padTime(inThirty.getDate());

  const hours = padTime(inThirty.getHours());
  const minutes = padTime(inThirty.getMinutes());

  dateInput.value = `${year}-${month}-${day}`;
  timeInput.value = `${hours}:${minutes}`;
};

// Header scroll effect
let lastScroll = 0;
window.addEventListener("scroll", () => {
  const currentScroll = window.pageYOffset;

  if (siteHeader) {
    if (currentScroll > 50) {
      siteHeader.classList.add("scrolled");
    } else {
      siteHeader.classList.remove("scrolled");
    }
  }

  lastScroll = currentScroll;
});

const closeNavOnResize = () => {
  if (siteNav && window.innerWidth > 900 && siteNav.classList.contains("open")) {
    siteNav.classList.remove("open");
  }
};

if (navToggle) {
  navToggle.addEventListener("click", () => {
    siteNav.classList.toggle("open");
    document.body.classList.toggle("nav-open");
  });
}

// Close nav when clicking outside
document.addEventListener("click", (e) => {
  if (siteNav && navToggle && !siteNav.contains(e.target) && !navToggle.contains(e.target)) {
    if (window.innerWidth <= 900) {
      siteNav.classList.remove("open");
      document.body.classList.remove("nav-open");
    }
  }
});

window.addEventListener("resize", closeNavOnResize);

if (bookingForm) {
  setDefaultBookingDateTime();

  bookingForm.addEventListener("focusin", () => {
    trackEvent("booking_form_start", { link_placement: placementOf(bookingForm) });
  }, { once: true });

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(bookingForm);
    const bookingParams = { trip_type: tripTypeOf(bookingForm), lead_time: leadTimeOf(bookingForm) };

    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    const successMessage = bookingForm.querySelector(".form-success");

    submitBtn.textContent = "Sending...";
    submitBtn.disabled = true;

    fetch(bookingForm.action, {
      method: "POST",
      body: formData,
      headers: {
        Accept: "application/json"
      }
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Submission failed");
        }
        trackEvent("booking_submit", bookingParams);
        bookingForm.reset();
        if (successMessage) {
          successMessage.classList.add("show");
        }
        submitBtn.textContent = "Submitted";
        submitBtn.style.background = "#059652";
      })
      .catch(() => {
        trackEvent("booking_error", { trip_type: bookingParams.trip_type });
        submitBtn.textContent = "Try Again";
      })
      .finally(() => {
        setTimeout(() => {
          submitBtn.textContent = originalText;
          submitBtn.style.background = "";
          submitBtn.disabled = false;
          if (successMessage) {
            successMessage.classList.remove("show");
          }

        setDefaultBookingDateTime();
        }, 5000);
      });
  });
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener("click", function (e) {
    const href = this.getAttribute("href");
    if (href === "#" || href === "#!") return;
    
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      const headerOffset = 80;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
      
      // Close mobile nav if open
      if (window.innerWidth <= 900) {
        if (siteNav) {
          siteNav.classList.remove("open");
        }
        document.body.classList.remove("nav-open");
      }
    }
  });
});
