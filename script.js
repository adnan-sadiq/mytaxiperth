const bookingForm = document.querySelector("#booking-form");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const siteHeader = document.querySelector(".site-header");

// ---- Conversion tracking ----------------------------------------------
// GA4 events (mark these as key events in GA4):
//   call_click      - tap on any tel: link
//   whatsapp_click  - tap on any wa.me link
//   booking_submit  - booking form accepted by the form service (success only)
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

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link) return;
  const href = link.getAttribute("href");
  const placement = link.className || link.closest("section, header, footer, div")?.className || "";
  if (href.startsWith("tel:")) {
    trackEvent("call_click", { link_placement: placement });
  } else if (href.includes("wa.me/")) {
    trackEvent("whatsapp_click", { link_placement: placement });
  }
});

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

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(bookingForm);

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
        trackEvent("booking_submit");
        bookingForm.reset();
        if (successMessage) {
          successMessage.classList.add("show");
        }
        submitBtn.textContent = "Submitted";
        submitBtn.style.background = "#059652";
      })
      .catch(() => {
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
